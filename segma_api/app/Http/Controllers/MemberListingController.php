<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Technical_data;
use App\Models\User;
use App\Models\Watch;
use App\Services\AdminActivityLogger;
use App\Services\ImageService;
use App\Services\NotificationService;
use App\Services\TelegramNotifier;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

/**
 * Members selling their own watches through SEGMA.
 *
 * Only members with an approved identity check can list. A new listing is a
 * draft watch (hidden from the catalogue) with listing_status "pending" until
 * an admin approves it. Buyers pay SEGMA through the normal checkout; when it
 * sells, the member is owed the price minus SEGMA's commission, which an admin
 * pays out by hand and marks as paid here.
 */
class MemberListingController extends Controller
{
    public function __construct(
        private ImageService $imageService,
        private NotificationService $notifications,
        private TelegramNotifier $telegram,
        private AdminActivityLogger $activityLogger,
    ) {
    }

    /* ---------------- The seller ---------------- */

    /** The signed-in member's own listings, newest first. */
    public function mine(Request $request)
    {
        $user = $request->user();
        $watches = Watch::where('seller_id', $user->id)->latest()->get();

        return response()->json([
            'can_sell' => $user->isIdentityVerified(),
            'identity_status' => $user->identityStatus(),
            'commission_percent' => (float) config('services.marketplace.commission_percent'),
            'listings' => $watches->map(fn (Watch $w) => $this->summary($w))->values(),
        ]);
    }

    public function store(Request $request)
    {
        $user = $request->user();
        abort_unless($user->isIdentityVerified(), 403, 'Verify your identity before selling a watch.');

        $maxPhotos = (int) config('services.marketplace.max_photos', 8);
        $data = $request->validate([
            'title' => ['required', 'string', 'min:3', 'max:120'],
            'collection_id' => ['required', 'integer', 'exists:categories,id'],
            'price' => ['required', 'numeric', 'min:100', 'max:9999999'],
            'retail_price' => ['nullable', 'numeric', 'min:0', 'max:9999999'],
            'condition' => ['required', Rule::in(['new', 'unworn', 'pre_owned', 'vintage'])],
            'box_papers' => ['required', Rule::in(['full_set', 'watch_only', 'box_only', 'papers_only'])],
            'production_year' => ['nullable', 'integer', 'min:1800', 'max:' . ((int) date('Y'))],
            'movement_type' => ['nullable', Rule::in(['automatic', 'manual', 'quartz', 'spring_drive'])],
            'gender' => ['required', Rule::in(['0', '1', '2'])],
            'reference' => ['nullable', 'string', 'max:100'],
            'serial_number' => ['required', 'string', 'max:100'],
            'case_diameter' => ['nullable', 'string', 'max:20'],
            'dial_color' => ['required', 'string', 'max:50'],
            'color' => ['nullable', 'string', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'case_materials' => ['nullable', 'array', 'max:6'],
            'case_materials.*' => ['integer', 'exists:case_materials,id'],
            'description' => ['required', 'string', 'min:40', 'max:5000'],
            'main_img' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
            'photos' => ['nullable', 'array', 'max:' . ($maxPhotos - 1)],
            'photos.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
        ], [
            'description.min' => 'Tell buyers a little more about the watch (at least 40 characters).',
            'price.min' => 'The price must be at least $100.',
        ]);

        $stored = [];
        try {
            $watch = DB::transaction(function () use ($request, $user, $data, &$stored) {
                $main = $this->imageService->uploadAndConvertToWebp($request->file('main_img'), 'watch/images', 700, 700, 95);
                $stored[] = $main;

                $diameter = trim((string) ($data['case_diameter'] ?? ''));
                $size = $diameter !== '' ? (is_numeric($diameter) ? "{$diameter} mm" : $diameter) : '';

                $watch = Watch::create([
                    'seller_id' => $user->id,
                    'title' => $data['title'],
                    'subTitle' => $this->subtitle($size, $data['condition']),
                    'brand' => Category::with('brand')->find($data['collection_id'])?->brand?->name,
                    'price' => $data['price'],
                    'retail_price' => $data['retail_price'] ?? null,
                    'review' => null,
                    'color' => $data['color'] ?? '#1a1a1a',
                    'made_in' => '',
                    'warranty' => '', // no SEGMA warranty on members' watches
                    'stock' => 1,
                    'size' => $size,
                    'release_date' => ($data['production_year'] ?? date('Y')) . '-01-01',
                    'description' => $data['description'],
                    'serial_number' => $data['serial_number'],
                    'gender' => (int) $data['gender'],
                    'main_img' => $main,
                    'condition' => $data['condition'],
                    'box_papers' => $data['box_papers'],
                    'production_year' => $data['production_year'] ?? null,
                    'movement_type' => $data['movement_type'] ?? null,
                    // Hidden from the catalogue until an admin approves it
                    'status' => 'draft',
                    'listing_status' => 'pending',
                ]);

                Technical_data::create([
                    'watch_id' => $watch->id,
                    'reference' => $data['reference'] ?? null,
                    'case_diameter' => $diameter ?: null,
                    'dial_color' => $data['dial_color'],
                    'features' => null,
                ]);

                $watch->categories()->attach($data['collection_id']);
                if (!empty($data['case_materials'])) {
                    $watch->case_materials()->attach(array_unique($data['case_materials']));
                }

                foreach ((array) $request->file('photos', []) as $photo) {
                    $path = $this->imageService->uploadAndConvertToWebp($photo, 'watch/images', 700, 1000, 95);
                    $stored[] = $path;
                    $watch->watch_images()->create(['image_path' => $path]);
                }

                return $watch;
            });
        } catch (\Throwable $e) {
            foreach ($stored as $path) {
                $this->imageService->deleteOldImage($path);
            }
            Log::error('Member listing failed', ['user_id' => $user->id, 'error' => $e->getMessage()]);
            return response()->json([
                'message' => 'We could not save your listing. Please try again.',
                'error' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }

        $seller = trim("{$user->first_name} {$user->last_name}");
        foreach ($this->adminUserIds() as $adminId) {
            $this->notifications->send(
                $adminId,
                'listing_submitted',
                '⌚ New watch to review',
                "{$seller} listed \"{$watch->title}\" for \$" . number_format((float) $watch->price, 2) . '.',
                ['watch_id' => $watch->id, 'admin' => true]
            );
        }
        $this->telegram->listingSubmitted($watch, $user);

        return response()->json([
            'message' => 'Thank you. Our team will review your watch before it goes on sale.',
            'listing' => $this->summary($watch->fresh()),
        ], 201);
    }

    /** The seller changes the price of a pending, rejected or live listing. */
    public function updatePrice(Request $request, int $id)
    {
        $watch = $this->ownListing($request, $id);
        abort_unless(in_array($watch->listing_status, ['pending', 'approved', 'rejected'], true), 422, 'This listing can no longer be changed.');

        $data = $request->validate(['price' => ['required', 'numeric', 'min:100', 'max:9999999']]);
        $watch->update(['price' => $data['price']]);

        return response()->json(['listing' => $this->summary($watch->fresh())]);
    }

    /** The seller takes a listing off sale. */
    public function withdraw(Request $request, int $id)
    {
        $watch = $this->ownListing($request, $id);
        abort_unless(in_array($watch->listing_status, ['pending', 'approved', 'rejected'], true), 422, 'This listing can no longer be withdrawn.');

        $watch->update(['listing_status' => 'withdrawn', 'status' => 'draft', 'is_exclusive' => false, 'is_new_arrival' => false]);

        return response()->json(['listing' => $this->summary($watch->fresh())]);
    }

    /* ---------------- The admin ---------------- */

    public function adminIndex(Request $request)
    {
        $status = $request->validate([
            'status' => ['nullable', Rule::in(['pending', 'approved', 'rejected', 'sold', 'withdrawn', 'payout_due'])],
        ])['status'] ?? null;

        $query = Watch::with('seller:id,first_name,last_name,email')
            ->whereNotNull('listing_status')
            ->latest();

        if ($status === 'payout_due') {
            $query->where('payout_status', 'due');
        } elseif ($status) {
            $query->where('listing_status', $status);
        }

        $counts = Watch::whereNotNull('listing_status')
            ->selectRaw('listing_status, count(*) as total')
            ->groupBy('listing_status')
            ->pluck('total', 'listing_status');

        return response()->json([
            'commission_percent' => (float) config('services.marketplace.commission_percent'),
            'counts' => [
                'pending' => (int) ($counts['pending'] ?? 0),
                'approved' => (int) ($counts['approved'] ?? 0),
                'rejected' => (int) ($counts['rejected'] ?? 0),
                'sold' => (int) ($counts['sold'] ?? 0),
                'withdrawn' => (int) ($counts['withdrawn'] ?? 0),
                'payout_due' => Watch::where('payout_status', 'due')->count(),
            ],
            'listings' => $query->limit(200)->get()->map(fn (Watch $w) => $this->summary($w, true))->values(),
        ]);
    }

    /** Approve or reject a member's listing. */
    public function review(Request $request, int $id)
    {
        $data = $request->validate([
            'action' => ['required', Rule::in(['approve', 'reject'])],
            'note' => ['nullable', 'string', 'max:1000', 'required_if:action,reject'],
        ], ['note.required_if' => 'Tell the seller what to change.']);

        $watch = Watch::whereNotNull('listing_status')->findOrFail($id);
        abort_unless(in_array($watch->listing_status, ['pending', 'rejected', 'approved'], true), 422, 'This listing can no longer be reviewed.');

        $approve = $data['action'] === 'approve';
        $watch->update([
            'listing_status' => $approve ? 'approved' : 'rejected',
            'status' => $approve ? 'published' : 'draft',
            'listing_note' => $approve ? null : $data['note'],
            'listing_reviewed_at' => now(),
        ]);

        if ($watch->seller_id) {
            $this->notifications->send(
                $watch->seller_id,
                'listing_update',
                $approve ? '✅ Your watch is on sale' : '✏️ Your listing needs changes',
                $approve
                    ? "\"{$watch->title}\" is now live in the SEGMA catalogue."
                    : "\"{$watch->title}\" was not approved: {$data['note']}",
                ['watch_id' => $watch->id, 'status' => $watch->listing_status]
            );
        }

        $this->activityLogger->record(
            $request->user(),
            $approve ? 'listing.approved' : 'listing.rejected',
            'watch',
            (int) $watch->id,
            $watch->title,
            ($approve ? 'Approved' : 'Rejected') . " the member listing \"{$watch->title}\".",
            $approve ? [] : ['note' => $data['note']]
        );

        return response()->json(['listing' => $this->summary($watch->fresh('seller'), true)]);
    }

    /** The admin paid the seller (by bank transfer) for a sold watch. */
    public function markPaidOut(Request $request, int $id)
    {
        $watch = Watch::where('payout_status', 'due')->findOrFail($id);
        $watch->update(['payout_status' => 'paid', 'paid_out_at' => now()]);

        if ($watch->seller_id) {
            $this->notifications->send(
                $watch->seller_id,
                'listing_update',
                '💸 Payment sent',
                'We sent you $' . number_format((float) $watch->payout_amount, 2) . " for \"{$watch->title}\".",
                ['watch_id' => $watch->id, 'status' => 'paid_out']
            );
        }

        $this->activityLogger->record(
            $request->user(),
            'listing.paid_out',
            'watch',
            (int) $watch->id,
            $watch->title,
            'Marked the seller as paid $' . number_format((float) $watch->payout_amount, 2) . " for \"{$watch->title}\".",
            ['amount' => (float) $watch->payout_amount]
        );

        return response()->json(['listing' => $this->summary($watch->fresh('seller'), true)]);
    }

    /* ---------------- Helpers ---------------- */

    private function ownListing(Request $request, int $id): Watch
    {
        $watch = Watch::whereNotNull('listing_status')->findOrFail($id);
        abort_unless((int) $watch->seller_id === (int) $request->user()->id, 403);
        return $watch;
    }

    private function subtitle(string $size, string $condition): string
    {
        $label = [
            'new' => 'New',
            'unworn' => 'Unworn',
            'pre_owned' => 'Pre-owned',
            'vintage' => 'Vintage',
        ][$condition] ?? '';

        return trim(implode(' · ', array_filter([$size, $label, 'Private seller'])));
    }

    private function adminUserIds(): array
    {
        return User::whereIn('email', Admin::pluck('email'))->pluck('id')->all();
    }

    private function summary(Watch $w, bool $forAdmin = false): array
    {
        $price = (float) $w->price;
        $row = [
            'id' => $w->id,
            'title' => $w->title,
            'brand' => $w->brand,
            'main_img' => $w->main_img_url,
            'price' => $price,
            'condition' => $w->condition,
            'listing_status' => $w->listing_status,
            'listing_note' => $w->listing_note,
            'payout_amount' => $w->payout_amount !== null ? (float) $w->payout_amount : Watch::payoutFor($price),
            'payout_status' => $w->payout_status,
            'paid_out_at' => $w->paid_out_at?->toIso8601String(),
            'created_at' => $w->created_at?->toIso8601String(),
            'reviewed_at' => $w->listing_reviewed_at?->toIso8601String(),
        ];

        if ($forAdmin) {
            $row['serial_number'] = $w->serial_number;
            $row['seller'] = $w->seller ? [
                'id' => $w->seller->id,
                'name' => trim("{$w->seller->first_name} {$w->seller->last_name}"),
                'email' => $w->seller->email,
            ] : null;
        }

        return $row;
    }
}
