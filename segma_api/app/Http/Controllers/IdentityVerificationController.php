<?php

namespace App\Http\Controllers;

use App\Models\IdentityVerification;
use App\Models\User;
use App\Services\AdminActivityLogger;
use App\Services\NotificationService;
use App\Services\TelegramNotifier;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Identity verification (KYC) for bidders.
 * Users send their legal details + ID card / passport photos + a selfie holding
 * the document; an admin approves or rejects. Only approved users may bid.
 *
 * Document images are encrypted with the app key and stored on the private
 * "identity" disk. They are never public: only admins can view them, through
 * document() below.
 */
class IdentityVerificationController extends Controller
{
    public function __construct(
        private NotificationService $notifications,
        private AdminActivityLogger $activityLogger,
        private TelegramNotifier $telegram,
    ) {
    }

    /** The signed-in user's own verification status (no document images). */
    public function mine(Request $request)
    {
        $user = $request->user();
        $latest = $user->latestIdentityVerification;

        return response()->json([
            'status' => $latest?->status ?? 'none',
            'verified' => $user->isIdentityVerified(),
            'verification' => $latest ? $this->summary($latest, false) : null,
            'bidding_limit' => $user->bidding_limit !== null ? (float) $user->bidding_limit : null,
            'is_pro' => (bool) $user->is_pro,
        ]);
    }

    /** Submit a verification (allowed when there is none, or the last one was rejected). */
    public function store(Request $request)
    {
        $user = $request->user();
        // Fresh query (not a cached relation): one open or approved check per user
        $open = $user->identityVerifications()->whereIn('status', ['pending', 'approved'])->first();
        if ($open) {
            return response()->json([
                'message' => $open->status === 'approved'
                    ? 'Your identity is already verified.'
                    : 'Your verification is being reviewed. We will notify you.',
            ], 422);
        }

        $image = ['required', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:8192'];
        $validated = $request->validate([
            'legal_first_name' => 'required|string|max:100',
            'legal_last_name' => 'required|string|max:100',
            'date_of_birth' => 'required|date|before:-18 years',
            'nationality' => 'required|string|max:100',
            'phone' => ['required', 'string', 'max:40', 'regex:/^[+0-9 ()\-.]{6,40}$/'],
            'address_line' => 'required|string|max:255',
            'city' => 'required|string|max:100',
            'postal_code' => 'nullable|string|max:20',
            'country' => 'required|string|max:100',
            'document_type' => ['required', Rule::in(IdentityVerification::DOCUMENT_TYPES)],
            'document_number' => 'required|string|min:4|max:50',
            'document_expiry' => 'required|date|after:today',
            'document_front' => $image,
            'document_back' => [Rule::requiredIf(fn () => $request->input('document_type') !== 'passport'), 'nullable', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:8192'],
            'selfie' => $image,
            'accept_terms' => 'accepted',
        ], [
            'date_of_birth.before' => 'You must be at least 18 years old to bid.',
            'document_expiry.after' => 'This document has expired. Please use a valid document.',
            'document_back.required' => 'Please add a photo of the back of your document.',
            'accept_terms.accepted' => 'You must confirm that your information is true and that your bids are binding.',
        ]);

        $stored = [];
        try {
            $stored['document_front_path'] = $this->storeEncrypted($request->file('document_front'), $user->id);
            if ($request->hasFile('document_back')) {
                $stored['document_back_path'] = $this->storeEncrypted($request->file('document_back'), $user->id);
            }
            $stored['selfie_path'] = $this->storeEncrypted($request->file('selfie'), $user->id);

            $verification = IdentityVerification::create(array_merge(
                collect($validated)->except(['document_front', 'document_back', 'selfie', 'accept_terms'])->all(),
                $stored,
                [
                    'user_id' => $user->id,
                    'status' => 'pending',
                    'terms_accepted_at' => now(),
                    'submitted_ip' => $request->ip(),
                    'submitted_user_agent' => mb_substr((string) $request->userAgent(), 0, 255),
                ]
            ));
        } catch (\Throwable $e) {
            foreach ($stored as $path) {
                Storage::disk('identity')->delete($path);
            }
            throw $e;
        }

        // Tell the admins there is something to review
        foreach ($this->adminUserIds() as $adminId) {
            $this->notifications->send(
                $adminId,
                'identity_submitted',
                '🪪 New identity verification',
                trim($user->first_name . ' ' . $user->last_name) . ' sent their ID for review.',
                ['verification_id' => $verification->id, 'user_id' => $user->id, 'admin' => true]
            );
        }

        // Phone alert for the owner (queued; no-op until Telegram is configured)
        $this->telegram->identitySubmitted($verification, $user);

        return response()->json([
            'message' => 'Thank you. Your identity is being reviewed. We will notify you.',
            'status' => 'pending',
            'verification' => $this->summary($verification, false),
        ], 201);
    }

    /** Admin: list verifications (pending first). */
    public function adminIndex(Request $request)
    {
        $filters = $request->validate([
            'status' => ['nullable', Rule::in(IdentityVerification::STATUSES)],
            'search' => 'nullable|string|max:100',
        ]);

        $items = IdentityVerification::query()
            ->with('user:id,first_name,last_name,email,profile_img,google_id,facebook_id,is_pro,bidding_limit')
            ->when($filters['status'] ?? null, fn ($q, $s) => $q->where('status', $s))
            ->when($filters['search'] ?? null, function ($q, $search) {
                $q->where(function ($w) use ($search) {
                    $w->where('legal_first_name', 'like', "%{$search}%")
                        ->orWhere('legal_last_name', 'like', "%{$search}%")
                        ->orWhereHas('user', fn ($u) => $u->where('email', 'like', "%{$search}%"));
                });
            })
            ->orderByRaw("CASE status WHEN 'pending' THEN 0 WHEN 'rejected' THEN 2 ELSE 1 END")
            ->latest('id')
            ->paginate(30);

        return response()->json([
            'data' => collect($items->items())->map(fn ($v) => $this->summary($v, true)),
            'current_page' => $items->currentPage(),
            'last_page' => $items->lastPage(),
            'total' => $items->total(),
            'pending_count' => IdentityVerification::where('status', 'pending')->count(),
        ]);
    }

    /** Admin: one verification with every detail (document number decrypted). */
    public function adminShow(IdentityVerification $verification)
    {
        $verification->load(['user', 'reviewer:id,first_name,last_name']);
        return response()->json($this->summary($verification, true, true));
    }

    /** Admin: stream one document image (decrypted). Never cached by the browser. */
    public function document(IdentityVerification $verification, string $file)
    {
        $column = IdentityVerification::FILES[$file] ?? null;
        $path = $column ? $verification->{$column} : null;
        abort_unless($path && Storage::disk('identity')->exists($path), 404);

        $payload = json_decode(Crypt::decryptString(Storage::disk('identity')->get($path)), true);

        return response(base64_decode($payload['data']), 200, [
            'Content-Type' => $payload['mime'] ?? 'application/octet-stream',
            'Content-Disposition' => 'inline; filename="' . $file . '.' . ($payload['ext'] ?? 'bin') . '"',
            'Cache-Control' => 'no-store, private',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /** Admin: approve or reject; when approving, PRO and the bidding limit can be set at the same time. */
    public function review(Request $request, IdentityVerification $verification)
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['approved', 'rejected'])],
            'rejection_reason' => 'required_if:status,rejected|nullable|string|max:500',
            'bidding_limit' => 'nullable|numeric|min:0|max:9999999999',
            'grant_pro' => 'sometimes|boolean',
        ]);

        $user = $verification->user;
        DB::transaction(function () use ($verification, $validated, $request, $user) {
            $verification->update([
                'status' => $validated['status'],
                'rejection_reason' => $validated['status'] === 'rejected' ? $validated['rejection_reason'] : null,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);

            if ($validated['status'] === 'approved') {
                if (array_key_exists('bidding_limit', $validated) && $validated['bidding_limit'] !== null) {
                    $user->forceFill(['bidding_limit' => $validated['bidding_limit']])->save();
                }
                if (!empty($validated['grant_pro']) && !$user->is_pro) {
                    $user->update(['is_pro' => true]);
                }
            }
        });

        $name = trim($verification->legal_first_name . ' ' . $verification->legal_last_name);
        $approved = $validated['status'] === 'approved';
        $user->refresh();

        $this->notifications->send(
            $user->id,
            'identity_update',
            $approved ? '✅ Identity verified' : 'Identity verification not accepted',
            $approved
                ? 'Your identity is verified.' . ($user->bidding_limit ? ' Your bidding limit is $' . number_format((float) $user->bidding_limit, 2) . '.' : '')
                : 'We could not verify your identity: ' . $validated['rejection_reason'] . ' You can send it again.',
            [
                'verification_id' => $verification->id,
                'status' => $validated['status'],
                'is_pro' => (bool) $user->is_pro,
                'bidding_limit' => $user->bidding_limit !== null ? (float) $user->bidding_limit : null,
            ]
        );

        $this->activityLogger->record(
            $request->user(),
            $approved ? 'identity.approved' : 'identity.rejected',
            'user',
            (int) $user->id,
            $name,
            ($approved ? 'Approved' : 'Rejected') . " the identity of {$name}"
                . ($approved && $user->bidding_limit ? ' (bidding limit $' . number_format((float) $user->bidding_limit, 2) . ')' : '')
                . (!$approved ? ". Reason: {$validated['rejection_reason']}" : '.'),
            ['verification_id' => $verification->id]
        );

        $verification->load(['user', 'reviewer:id,first_name,last_name']);
        return response()->json($this->summary($verification, true, true));
    }

    /** Encrypt the upload (app key) and store it on the private identity disk. */
    private function storeEncrypted(UploadedFile $file, int $userId): string
    {
        $path = "user-{$userId}/" . Str::uuid() . '.enc';
        Storage::disk('identity')->put($path, Crypt::encryptString(json_encode([
            'mime' => $file->getMimeType(),
            'ext' => strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'bin'),
            'data' => base64_encode($file->get()),
        ])));
        return $path;
    }

    private function adminUserIds(): array
    {
        return User::whereIn('email', \App\Models\Admin::pluck('email'))->pluck('id')->all();
    }

    private function summary(IdentityVerification $v, bool $forAdmin, bool $full = false): array
    {
        $data = [
            'id' => $v->id,
            'status' => $v->status,
            'legal_first_name' => $v->legal_first_name,
            'legal_last_name' => $v->legal_last_name,
            'document_type' => $v->document_type,
            'submitted_at' => $v->created_at?->toIso8601String(),
            'reviewed_at' => $v->reviewed_at?->toIso8601String(),
            'rejection_reason' => $v->rejection_reason,
        ];

        if (!$forAdmin) {
            return $data;
        }

        $user = $v->user;
        $data['user'] = $user ? [
            'id' => $user->id,
            'name' => trim($user->first_name . ' ' . $user->last_name),
            'email' => $user->email,
            'avatar' => $user->profile_img_url,
            'is_pro' => (bool) $user->is_pro,
            'bidding_limit' => $user->bidding_limit !== null ? (float) $user->bidding_limit : null,
        ] : null;

        if ($full) {
            $data += [
                'date_of_birth' => $v->date_of_birth?->toDateString(),
                'nationality' => $v->nationality,
                'phone' => $v->phone,
                'address_line' => $v->address_line,
                'city' => $v->city,
                'postal_code' => $v->postal_code,
                'country' => $v->country,
                'document_number' => $v->document_number,
                'document_expiry' => $v->document_expiry?->toDateString(),
                'has_back' => (bool) $v->document_back_path,
                'terms_accepted_at' => $v->terms_accepted_at?->toIso8601String(),
                'submitted_ip' => $v->submitted_ip,
                'submitted_user_agent' => $v->submitted_user_agent,
                'reviewed_by' => $v->reviewer ? trim($v->reviewer->first_name . ' ' . $v->reviewer->last_name) : null,
                'history_count' => IdentityVerification::where('user_id', $v->user_id)->count(),
            ];
        }

        return $data;
    }
}
