<?php

namespace App\Http\Controllers;

use App\Events\BidPlaced;
use App\Events\AuctionEnded;
use App\Events\AuctionUpdated;
use App\Events\LiveAuctionStarted;
use App\Events\NotificationSent;
use App\Http\Resources\AuctionResource;
use App\Models\Auction;
use App\Models\Bid;
use App\Models\SegmaNotification;
use App\Models\User;
use App\Models\Watch;
use App\Services\AdminActivityLogger;
use App\Services\AuctionFinalizer;
use App\Services\ImageService;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AuctionController extends Controller
{
    public function __construct(
        private ImageService $imageService,
        private AdminActivityLogger $activityLogger
    ) {
        //
    }

    /**
     * Order auctions live first, then upcoming, then ended
     * (highest bid first within each group).
     */
    private function orderByStatus($query)
    {
        $now = now();

        return $query
            ->orderByRaw(
                "CASE
                    WHEN stream_status = 'ended' OR ends_at <= ? THEN 2
                    WHEN stream_status = 'scheduled' OR (start_at IS NOT NULL AND start_at > ?) THEN 1
                    ELSE 0
                 END",
                [$now, $now]
            )
            ->orderBy('current_bid', 'desc');
    }

    public function index()
    {
        // Public list: only verified (visible) auctions
        $auctions = $this->orderByStatus(Auction::where('verified', 1)->with('watch'))->get();

        return response()->json(AuctionResource::collection($auctions));
    }

    public function adminIndex(Request $request)
    {
        $filters = $request->validate([
            'search' => 'sometimes|nullable|string|max:200',
            'stream_status' => 'sometimes|nullable|in:scheduled,live,ended',
            'verified' => 'sometimes|nullable|boolean',
            'page' => 'sometimes|integer|min:1',
        ]);

        // winner loaded so the list can show "Won by …"
        $auctions = Auction::with(['watch', 'winner'])
            ->when($filters['search'] ?? null, fn($query, $search) =>
                $query->whereHas('watch', fn($watchQuery) =>
                    $watchQuery->where('title', 'like', "%{$search}%")
                        ->orWhere('brand', 'like', "%{$search}%")
                )
            )
            ->when($filters['stream_status'] ?? null, fn($query, $status) =>
                $query->where('stream_status', $status)
            )
            ->when(array_key_exists('verified', $filters), fn($query) =>
                $query->where('verified', $filters['verified'])
            )
            ->latest()
            ->paginate(25)
            ->withQueryString();

        return response()->json(AuctionResource::collection($auctions));
    }

    public function show($id)
    {
        // Fetch a specific auction by ID
        $auction = Auction::where('verified', 1)->with('watch','winner')->findOrFail($id);

        return response()->json(new AuctionResource($auction));
    }

    public function top_auctions(Request $request)
    {

        // Homepage list: live auctions first, then upcoming, then ended
        $auctions = $this->orderByStatus(Auction::where('verified', 1)->with('watch'))->get();

        return response()->json(AuctionResource::collection($auctions));
    }

    public function store(Request $request)
    {
        // Validate and create a new auction
        $validatedData = $request->validate([
            'watch_id' => 'required|exists:watches,id',
            'start_at' => 'required|date',
            'ends_at' => 'required|date|after:start_at',
            'starting_bid' => 'nullable|numeric|decimal:0,2|min:0.01',
            'min_bid_increment' => 'nullable|numeric|decimal:0,2|min:0.01',
            'stream_status' => 'nullable|string',
            'background_image' => 'nullable|image|max:4096|dimensions:min_ratio=16/9',
        ]);

        if ($request->hasFile('background_image')) {
            $validatedData['background_image'] = $this->imageService->uploadAndConvertToWebp(
                $request->file('background_image'),
                'auctions/background_images',
                2700,
                1500,
                100
            );
        }

        

        $watch = Watch::findOrFail($validatedData['watch_id']);



        $validatedData['starting_bid'] = $validatedData['starting_bid']
            ?? round((float) $watch->price * 0.8, 2);
        $validatedData['min_bid_increment'] = $validatedData['min_bid_increment'] ?? 1;
        $validatedData['current_bid'] = $validatedData['starting_bid'];

        $auction = Auction::create($validatedData);

        $streamKey = 'auction_' . $auction->id . '_' . Str::random(40);

        $auction->update([
            'stream_key' => $streamKey,
            'stream_url' => rtrim(config('streaming.hls_base_url'), '/') . "/{$streamKey}/index.m3u8",
            'stream_status' => 'scheduled',
        ]);

        $auctionData = (new AuctionResource($auction->load('watch')))->resolve($request);
        $auctionData['stream_key'] = $streamKey;
        $auctionData['rtmp_url'] = config('streaming.rtmp_ingest_url');

        return response()->json($auctionData, 201);
    }

    public function update(Request $request, $id)
    {
        // Validate and update an existing auction
        $auction = Auction::findOrFail($id);

        $validatedData = $request->validate([
            'background_image' => 'nullable|image|max:4096|dimensions:min_ratio=16/9',
            'start_at' => 'required|date',
            'ends_at' => 'required|date|after:start_at',
            'stream_key' => 'nullable|string',
            'watch_id' => 'required|exists:watches,id',
            'stream_status' => 'nullable|string',
            'starting_bid' => 'sometimes|required|numeric|decimal:0,2|min:0.01',
            'min_bid_increment' => 'sometimes|required|numeric|decimal:0,2|min:0.01',
        ]);

        if (array_key_exists('starting_bid', $validatedData)) {
            $validatedData['current_bid'] = $validatedData['starting_bid'];
        }
        if ($request->hasFile('background_image')) {
            $validatedData['background_image'] = $this->imageService->uploadAndConvertToWebp(
                $request->file('background_image'),
                'auctions/background_images',
                2700,
                1500,
                100
            );
        }

        if (isset($validatedData['stream_key'])) {
            $validatedData['stream_url'] =
                rtrim(config('streaming.hls_base_url'), '/') .
                "/{$validatedData['stream_key']}/index.m3u8";
        }

        $auction->update($validatedData);

        return response()->json(new AuctionResource($auction));
    }

    /** Live = streaming and not past its end time. */
    private function isLive(Auction $auction): bool
    {
        return $auction->stream_status === 'live'
            && ($auction->ends_at === null || $auction->ends_at > now());
    }

    /** Admin view of an auction: public data + stream settings for OBS. */
    private function adminPayload(Auction $auction): array
    {
        $auction->loadMissing(['watch', 'winner']);
        $user = config('streaming.publish_user');
        $pass = config('streaming.publish_pass');
        $key = $auction->stream_key;

        return array_merge((new AuctionResource($auction))->resolve(), [
            'stream_key' => $key,
            'rtmp_url' => config('streaming.rtmp_ingest_url'),
            // What to paste into OBS "Stream Key" (includes the publish login when configured)
            'obs_stream_key' => $key ? ($user && $pass ? "{$key}?user={$user}&pass={$pass}" : $key) : null,
            'publish_credentials_configured' => (bool) ($user && $pass),
            'messages_count' => $auction->messages()->count(),
            // Full details of the winner / leading bidder (admins only)
            'winner_details' => $this->winnerDetails($auction),
            'is_live' => $this->isLive($auction),
            'is_ended' => $auction->stream_status === 'ended' || ($auction->ends_at && $auction->ends_at <= now()),
        ]);
    }

    /** Everything an admin needs to contact and serve the winner. */
    private function winnerDetails(Auction $auction): ?array
    {
        $u = $auction->winner;
        if (!$u) {
            return null;
        }

        return [
            'id' => $u->id,
            'full_name' => trim(($u->title ? $u->title . ' ' : '') . $u->first_name . ' ' . $u->last_name),
            'first_name' => $u->first_name,
            'last_name' => $u->last_name,
            'email' => $u->email,
            'email_verified' => (bool) $u->email_verified_at,
            'avatar' => $u->profile_img_url,
            'country' => $u->country_region,
            'language' => $u->language,
            'birth_date' => $u->birth_date?->toDateString(),
            'member_since' => $u->created_at?->toDateString(),
            'is_pro' => (bool) $u->is_pro,
            'login_method' => $u->google_id ? 'Google' : ($u->facebook_id ? 'Facebook' : 'Email & password'),
            'auctions_won' => Auction::where('winner_id', $u->id)->where('stream_status', 'ended')->count(),
            'orders_count' => \App\Models\Order::where('user_id', $u->id)->count(),
            'last_shipping_address' => \App\Models\Order::where('user_id', $u->id)->whereNotNull('shipping_address')->latest()->value('shipping_address'),
            'bidding_limit' => $u->bidding_limit !== null ? (float) $u->bidding_limit : null,
            // Verified legal identity (what the user proved with their ID / passport)
            'identity' => $this->verifiedIdentity($u),
        ];
    }

    private function verifiedIdentity(User $u): ?array
    {
        $v = $u->identityVerifications()->where('status', 'approved')->first();
        if (!$v) {
            return null;
        }
        return [
            'verification_id' => $v->id,
            'legal_name' => trim($v->legal_first_name . ' ' . $v->legal_last_name),
            'date_of_birth' => $v->date_of_birth?->toDateString(),
            'nationality' => $v->nationality,
            'phone' => $v->phone,
            'address' => trim(implode(', ', array_filter([$v->address_line, trim(($v->postal_code ?? '') . ' ' . $v->city), $v->country]))),
            'document_type' => $v->document_type,
            'verified_at' => $v->reviewed_at?->toIso8601String(),
        ];
    }

    /** Admin: every bid of an auction (newest first), with who, how much, when and from where. */
    public function adminBids($id)
    {
        $auction = Auction::findOrFail($id);
        $bids = $auction->bids()
            ->with(['user:id,first_name,last_name,email,profile_img,google_id,facebook_id', 'user.latestIdentityVerification'])
            ->latest('id')
            ->limit(500)
            ->get();
        $cancellers = User::whereIn('id', $bids->pluck('cancelled_by')->filter()->unique())
            ->get(['id', 'first_name', 'last_name'])->keyBy('id');

        return response()->json([
            'data' => $bids->map(fn (Bid $b) => [
                'id' => $b->id,
                'amount' => (float) $b->amount,
                'previous_amount' => (float) $b->previous_amount,
                'status' => $b->status,
                'created_at' => $b->created_at?->toIso8601String(),
                'ip' => $b->ip,
                'user' => $b->user ? [
                    'id' => $b->user->id,
                    'name' => trim($b->user->first_name . ' ' . $b->user->last_name),
                    'email' => $b->user->email,
                    'avatar' => $b->user->profile_img_url,
                    'identity_status' => $b->user->latestIdentityVerification?->status ?? 'none',
                ] : null,
                'cancelled_at' => $b->cancelled_at?->toIso8601String(),
                'cancel_reason' => $b->cancel_reason,
                'cancelled_by' => $b->cancelled_by && isset($cancellers[$b->cancelled_by])
                    ? trim($cancellers[$b->cancelled_by]->first_name . ' ' . $cancellers[$b->cancelled_by]->last_name)
                    : null,
            ])->values(),
            // Bids placed before the history existed are counted but not listed
            'unrecorded_bids' => max(0, (int) $auction->number_of_bids - $bids->where('status', 'active')->count()),
        ]);
    }

    /**
     * Admin: cancel a fake / mistaken bid. The price and leading bidder go back
     * to the highest remaining bid (or the starting bid). If the auction already
     * ended, the next bidder becomes the winner and is notified.
     */
    public function cancelBid(Request $request, $id, $bidId)
    {
        $validated = $request->validate(['reason' => 'required|string|min:3|max:500']);

        $result = DB::transaction(function () use ($id, $bidId, $validated, $request) {
            $auction = Auction::lockForUpdate()->findOrFail($id);
            $bid = $auction->bids()->lockForUpdate()->findOrFail($bidId);
            if ($bid->status !== 'active') {
                return response()->json(['message' => 'This bid is already cancelled.'], 422);
            }

            $bid->update([
                'status' => 'cancelled',
                'cancelled_by' => $request->user()->id,
                'cancelled_at' => now(),
                'cancel_reason' => $validated['reason'],
            ]);

            $previousWinnerId = $auction->winner_id;
            $leader = $auction->bids()->active()->orderByDesc('amount')->orderByDesc('id')->first();
            $auction->update([
                'current_bid' => $leader ? $leader->amount : ($auction->starting_bid ?? 0),
                'winner_id' => $leader?->user_id,
                'number_of_bids' => max(0, (int) $auction->number_of_bids - 1),
            ]);

            return [$auction, $bid, $previousWinnerId, $leader];
        });

        if ($result instanceof \Illuminate\Http\JsonResponse) {
            return $result;
        }
        [$auction, $bid, $previousWinnerId, $leader] = $result;
        $auction->load('watch');
        $title = $auction->watch?->title ?? "Auction #{$auction->id}";
        $notifications = app(NotificationService::class);

        $notifications->send(
            $bid->user_id,
            'bid_cancelled',
            'Your bid was cancelled',
            'Your bid of $' . number_format((float) $bid->amount, 2) . " on {$title} was cancelled by SEGMA. Reason: {$validated['reason']}",
            ['auction_id' => $auction->id, 'bid_id' => $bid->id, 'amount' => (float) $bid->amount]
        );

        if ($auction->stream_status === 'ended' && $leader && $leader->user_id !== $previousWinnerId) {
            $notifications->send(
                $leader->user_id,
                'auction_won',
                '🏆 You won the auction!',
                "The previous winning bid on {$title} was cancelled. Your bid of $" . number_format((float) $leader->amount, 2) . ' is now the winning bid.',
                ['auction_id' => $auction->id, 'amount' => (float) $leader->amount]
            );
        }

        $this->activityLogger->record(
            $request->user(),
            'auction.bid_cancelled',
            'auction',
            (int) $auction->id,
            $title,
            'Cancelled a bid of $' . number_format((float) $bid->amount, 2) . " on \"{$title}\". Reason: {$validated['reason']}",
            ['bid_id' => $bid->id, 'bidder_id' => $bid->user_id, 'new_winner_id' => $leader?->user_id]
        );

        $fresh = $auction->fresh(['watch', 'winner']);
        broadcast(new AuctionUpdated($fresh));

        return response()->json($this->adminPayload($fresh));
    }

    /** Admin: full details of one auction, including the OBS settings. */
    public function adminShow($id)
    {
        return response()->json($this->adminPayload(Auction::findOrFail($id)));
    }

    /**
     * Admin: safely edit an auction.
     * - end time: change or extend (not once the auction is over)
     * - start time: only before it goes live
     * - starting bid: only while there are no bids (it also resets the current bid)
     * - minimum increment, background image: any time
     */
    public function adminUpdate(Request $request, $id)
    {
        $auction = Auction::with('watch')->findOrFail($id);
        $validated = $request->validate([
            'ends_at' => 'sometimes|date',
            'start_at' => 'sometimes|date',
            'extend_minutes' => 'sometimes|integer|min:1|max:43200', // up to 30 days
            'starting_bid' => 'sometimes|numeric|decimal:0,2|min:0.01',
            'min_bid_increment' => 'sometimes|numeric|decimal:0,2|min:0.01',
            'background_image' => 'nullable|image|max:4096|dimensions:min_ratio=16/9',
        ]);

        $ended = $auction->stream_status === 'ended' || ($auction->ends_at && $auction->ends_at <= now() && $auction->stream_status === 'live');
        $errors = [];
        $changes = [];

        // End time (direct value or "extend by N minutes")
        if (isset($validated['ends_at']) || isset($validated['extend_minutes'])) {
            if ($ended) {
                $errors['ends_at'] = 'This auction is over; its end time can no longer be changed.';
            } else {
                $newEnd = isset($validated['extend_minutes'])
                    ? ($auction->ends_at && $auction->ends_at > now() ? $auction->ends_at->copy() : now())->addMinutes((int) $validated['extend_minutes'])
                    : \Illuminate\Support\Carbon::parse($validated['ends_at']);
                $start = isset($validated['start_at']) ? \Illuminate\Support\Carbon::parse($validated['start_at']) : $auction->start_at;
                if ($newEnd <= now()) {
                    $errors['ends_at'] = 'The end time must be in the future.';
                } elseif ($start && $newEnd <= $start) {
                    $errors['ends_at'] = 'The end time must be after the start time.';
                } else {
                    $changes['ends_at'] = $newEnd;
                }
            }
        }

        // Start time: only before going live
        if (isset($validated['start_at'])) {
            if ($auction->stream_status !== 'scheduled') {
                $errors['start_at'] = 'The start time can only be changed before the auction goes live.';
            } else {
                $changes['start_at'] = \Illuminate\Support\Carbon::parse($validated['start_at']);
            }
        }

        // Starting bid: only without bids (it also becomes the current bid)
        if (isset($validated['starting_bid']) && (float) $validated['starting_bid'] !== (float) $auction->starting_bid) {
            if ((int) $auction->number_of_bids > 0) {
                $errors['starting_bid'] = 'Bids have been placed; the starting bid can no longer change.';
            } else {
                $changes['starting_bid'] = $validated['starting_bid'];
                $changes['current_bid'] = $validated['starting_bid'];
            }
        }

        if (isset($validated['min_bid_increment'])) {
            $changes['min_bid_increment'] = $validated['min_bid_increment'];
        }

        if ($errors) {
            throw \Illuminate\Validation\ValidationException::withMessages($errors);
        }

        if ($request->hasFile('background_image')) {
            $old = $auction->background_image;
            $changes['background_image'] = $this->imageService->uploadAndConvertToWebp($request->file('background_image'), 'auctions/background_images', 2700, 1500, 100);
            if ($old) $this->imageService->deleteOldImage($old);
        }

        if ($changes) {
            $before = $auction->only(array_keys($changes));
            $auction->update($changes);
            broadcast(new AuctionUpdated($auction->fresh('watch')));

            $title = $auction->watch?->title ?? "Auction #{$auction->id}";
            $this->activityLogger->record(
                $request->user(),
                'auction.updated',
                'auction',
                (int) $auction->id,
                $title,
                "Updated auction \"{$title}\" (" . implode(', ', array_diff(array_keys($changes), ['current_bid'])) . ').',
                ['before' => collect($before)->map(fn ($v) => (string) $v)->all()]
            );
        }

        return response()->json($this->adminPayload($auction->fresh()));
    }

    /**
     * Admin: show or hide an auction on the public site (reversible).
     * The public lists only verified auctions, so hiding = un-verifying.
     */
    public function setVisibility(Request $request, $id)
    {
        $validated = $request->validate(['visible' => 'required|boolean']);
        $auction = Auction::with('watch')->findOrFail($id);

        $auction->update(['verified' => $validated['visible']]);

        $title = $auction->watch?->title ?? "Auction #{$auction->id}";
        $this->activityLogger->record(
            $request->user(),
            $validated['visible'] ? 'auction.shown' : 'auction.hidden',
            'auction',
            (int) $auction->id,
            $title,
            ($validated['visible'] ? 'Showed' : 'Hid') . " auction \"{$title}\" on the site."
        );

        return response()->json(new AuctionResource($auction));
    }

    /**
     * Admin: permanently delete an auction (its chat messages go with it via
     * the foreign key). The watch itself is never deleted. Live auctions must
     * be ended first.
     */
    public function destroy(Request $request, $id)
    {
        $auction = Auction::with('watch')->findOrFail($id);

        $isLive = $auction->stream_status === 'live'
            && ($auction->ends_at === null || $auction->ends_at > now());
        if ($isLive) {
            return response()->json([
                'message' => 'This auction is live. End it before deleting it.',
            ], 409);
        }

        $title = $auction->watch?->title ?? "Auction #{$auction->id}";
        $backgroundImage = $auction->background_image;

        $auction->delete();

        if ($backgroundImage) {
            $this->imageService->deleteOldImage($backgroundImage);
        }

        $this->activityLogger->record(
            $request->user(),
            'auction.deleted',
            'auction',
            (int) $id,
            $title,
            "Deleted auction \"{$title}\" (current bid \$" . number_format((float) $auction->current_bid, 2) . ')',
            ['watch_id' => $auction->watch_id, 'stream_status' => $auction->stream_status]
        );

        Log::channel('auction')->info('Auction deleted', ['auction_id' => $id, 'watch_id' => $auction->watch_id]);

        return response()->json(['message' => 'Auction deleted.']);
    }

    public function verify($id)
    {
        // Verify an auction
        $auction = Auction::findOrFail($id);
        $auction->verified = true;
        $auction->save();

        Log::channel('auction')->info('Auction verified', [
            'auction_id' => $id,
            'watch_id' => $auction->watch_id,
        ]);

        return response()->json(new AuctionResource($auction));
    }

    public function bid($id, Request $request)
    {
        // Who may bid: PRO member + verified identity + a bidding limit set by an admin
        $bidder = $request->user();
        if ($refusal = $this->biddingRefusal($bidder)) {
            return response()->json($refusal, 403);
        }

        $result = DB::transaction(function () use ($id, $request) {
            $auction = Auction::lockForUpdate()->findOrFail($id);

            if ($auction->stream_status !== 'live') {
                Log::channel('auction')->warning('Bid rejected - auction not live', [
                    'auction_id' => $id,
                    'status' => $auction->stream_status,
                ]);
                return response()->json([
                    'message' => 'Bidding is only allowed during a live auction.',
                ], 403);
            }

            if ($auction->winner_id === $request->user()->id) {
                return response()->json([
                    'message' => 'You are already the highest bidder. Wait for another bid.',
                ], 422);
            }

            $minBid = round(
                (float) $auction->current_bid + (float) $auction->min_bid_increment,
                2
            );
            $maxBid = round((float) $auction->current_bid + $auction->maxRaise(), 2);
            $validated = $request->validate([
                'bid' => ['required', 'numeric', 'decimal:0,2', 'min:' . $minBid],
            ]);

            if ((float) $validated['bid'] > $maxBid) {
                return response()->json([
                    'message' => 'That raise is too big. The highest bid you can place right now is $'
                        . number_format($maxBid, 2) . '.',
                    'code' => 'raise_too_big',
                    'max_bid' => $maxBid,
                ], 422);
            }

            $limit = (float) $request->user()->bidding_limit;
            if ((float) $validated['bid'] > $limit) {
                return response()->json([
                    'message' => 'This bid is above your bidding limit of $' . number_format($limit, 2)
                        . '. Contact SEGMA to raise your limit.',
                    'code' => 'over_limit',
                    'bidding_limit' => $limit,
                ], 422);
            }

            $previousWinnerId = $auction->winner_id;
            $previousAmount = $auction->current_bid;

            $auction->update([
                'current_bid' => $validated['bid'],
                'number_of_bids' => $auction->number_of_bids + 1,
                'winner_id' => $request->user()->id,
            ]);

            // Keep every bid (history + who/where), so a fake bid can be cancelled
            Bid::create([
                'auction_id' => $auction->id,
                'user_id' => $request->user()->id,
                'amount' => $validated['bid'],
                'previous_amount' => $previousAmount,
                'ip' => $request->ip(),
                'user_agent' => mb_substr((string) $request->userAgent(), 0, 255),
            ]);

            // Notify the previous leading bidder that they've been outbid
            if ($previousWinnerId && $previousWinnerId !== $request->user()->id) {
                app(NotificationService::class)->send(
                    $previousWinnerId,
                    'outbid',
                    '🔔 You\'ve been outbid!',
                    'Someone placed a higher bid of $' . number_format($validated['bid'], 2)
                        . ' on ' . ($auction->watch->title ?? 'the auction') . '.',
                    ['auction_id' => $auction->id, 'amount' => $validated['bid']]
                );
            }

            return $auction->load('winner');
        });

        if ($result instanceof \Illuminate\Http\JsonResponse) {
            return $result;
        }

        $auction = $result;

        Log::channel('auction')->info('Bid placed', [
            'auction_id' => $id,
            'bid' => $auction->current_bid,
            'user_id' => $request->user()->id,
            'total_bids' => $auction->number_of_bids,
        ]);

        broadcast(new BidPlaced($auction))->toOthers();

        return response()->json(new AuctionResource($auction));
    }

    /**
     * Why this user may not bid yet (null = allowed). The "code" lets the
     * auction page show the right next step.
     */
    private function biddingRefusal(User $user): ?array
    {
        if (!$user->is_pro) {
            return [
                'message' => 'Only PRO members can place bids. Contact SEGMA to get a PRO membership.',
                'code' => 'pro_required',
            ];
        }
        if (!$user->isIdentityVerified()) {
            return [
                'message' => 'Verify your identity (ID card or passport) before bidding. Go to My SEGMA → Identity verification.',
                'code' => 'identity_required',
            ];
        }
        if ($user->bidding_limit === null || (float) $user->bidding_limit <= 0) {
            return [
                'message' => 'Your bidding limit has not been set yet. SEGMA will set it after reviewing your account.',
                'code' => 'limit_required',
            ];
        }
        return null;
    }

    public function end($id)
    {
        $auction = Auction::findOrFail($id);

        // Ends it now, tells viewers, notifies the winner and the admins
        app(AuctionFinalizer::class)->finalize($auction, endNow: true);

        return response()->json(new AuctionResource($auction->load(['watch', 'winner'])));
    }

    public function setAuctionStreamLive($id, Request $request)
    {
        $request->validate([
            'ends_at' => 'nullable|date|after:now',
        ]);
        $auction = Auction::findOrFail($id);

        if ($auction->stream_status === 'live' ) {
            return response()->json([
                'message' => 'Auction is already live.',
            ], 400);
        }

          if ($auction->stream_status === 'ended' ) {
            return response()->json([
                'message' => 'Auction has already ended.',
            ], 400);
        }

        $auction->update([
            'stream_status' => 'live',
            'start_at' => now(),
            'ends_at' =>  $request->input('ends_at') ??now()->addHours(1) , // Set the auction to end in 1 hour
        ]);

        broadcast(new LiveAuctionStarted($auction));

        return response()->json(new AuctionResource($auction));
    }
}