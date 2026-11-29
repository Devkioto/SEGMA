<?php

namespace App\Http\Controllers;

use App\Events\BidPlaced;
use App\Events\AuctionEnded;
use App\Events\LiveAuctionStarted;
use App\Events\NotificationSent;
use App\Http\Resources\AuctionResource;
use App\Models\Auction;
use App\Models\SegmaNotification;
use App\Models\Watch;
use App\Services\AdminActivityLogger;
use App\Services\ImageService;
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

        $auctions = Auction::with('watch')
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
            $validated = $request->validate([
                'bid' => ['required', 'numeric', 'decimal:0,2', 'min:' . $minBid],
            ]);

            $previousWinnerId = $auction->winner_id;

            $auction->update([
                'current_bid' => $validated['bid'],
                'number_of_bids' => $auction->number_of_bids + 1,
                'winner_id' => $request->user()->id,
            ]);

            // Notify the previous leading bidder that they've been outbid
            if ($previousWinnerId && $previousWinnerId !== $request->user()->id) {
                $notification = SegmaNotification::create([
                    'user_id' => $previousWinnerId,
                    'type'    => 'outbid',
                    'title'   => '🔔 You\'ve been outbid!',
                    'message' => 'Someone placed a higher bid of $' . number_format($validated['bid'], 2)
                                 . ' on ' . ($auction->watch->title ?? 'the auction') . '.',
                    'data'    => ['auction_id' => $auction->id, 'amount' => $validated['bid']],
                ]);
                broadcast(new NotificationSent($notification));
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

    public function end($id)
    {
        $auction = Auction::findOrFail($id);

        if ($auction->stream_status !== 'ended') {
            $auction->update([
                'stream_status' => 'ended',
                'ends_at' => now(),
            ]);

            $auction->load(['watch', 'winner']);
            broadcast(new AuctionEnded($auction));

            // Notify the winner
            if ($auction->winner_id) {
                $notification = SegmaNotification::create([
                    'user_id' => $auction->winner_id,
                    'type'    => 'auction_won',
                    'title'   => '🏆 You won the auction!',
                    'message' => 'Congratulations! You won the auction for '
                                 . ($auction->watch->title ?? 'a watch')
                                 . ' with a bid of $' . number_format($auction->current_bid, 2) . '.',
                    'data'    => ['auction_id' => $auction->id],
                ]);
                broadcast(new NotificationSent($notification));
            }
        }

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