<?php

namespace App\Http\Controllers;

use App\Events\BidPlaced;
use App\Events\LiveAuctionStarted;
use App\Http\Resources\AuctionResource;
use App\Models\Auction;
use App\Models\Watch;
use App\Services\ImageService;
use Illuminate\Http\Request;

class AuctionController extends Controller
{
    public function __construct(private ImageService $imageService)
    {
        //
    }

    public function index()
    {
        // Fetch all auctions with pagination
        $limit = 12;
        $auctions = Auction::where('verified', 1)
            ->with('watch' => fn($q) => $q->select('id', 'title', 'price', 'main_img', 'review'))
            ->select('id', 'watch_id', 'current_bid', 'start_at', 'ends_at', 'winner_id', 'verified')
            ->paginate($limit);

        return response()->json(AuctionResource::collection($auctions));
    }

    public function show($id)
    {
        // Fetch a specific auction by ID
        $auction = Auction::where('verified', 1)
            ->with([
                'watch' => fn($q) => $q->select('id', 'title', 'price', 'main_img', 'description'),
                'winner' => fn($q) => $q->select('id', 'name', 'email')
            ])
            ->select('id', 'watch_id', 'current_bid', 'start_at', 'ends_at', 'winner_id', 'verified')
            ->findOrFail($id);

        return response()->json(new AuctionResource($auction));
    }

    public function top_auctions(Request $request)
    {
        $limit = 10;
        $auctions = Auction::where('verified', 1)
            ->with('watch' => fn($q) => $q->select('id', 'title', 'price', 'main_img', 'review'))
            ->select('id', 'watch_id', 'current_bid', 'start_at', 'ends_at', 'winner_id', 'verified')
            ->orderBy('current_bid', 'desc')
            ->paginate($limit);

        return response()->json(AuctionResource::collection($auctions));
    }

    public function store(Request $request)
    {
        // Validate and create a new auction
        $validatedData = $request->validate([
            'watch_id' => 'required|exists:watches,id',
            'start_at' => 'required|date',
            'ends_at' => 'required|date|after:start_at',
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



        $validatedData['current_bid'] = $watch->price * 0.8; // Set the current bid to 80% of the watch price

        $auction = Auction::create($validatedData);

        $streamKey = 'auction_' . $auction->id . '_' . now()->timestamp;

        $auction->update([
            'stream_key' => $streamKey,
            'stream_url' => "http://localhost:8080/hls/{$streamKey}.m3u8"
        ]);

        return response()->json(new AuctionResource($auction), 201);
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
        ]);

        $watch = Watch::findOrFail($validatedData['watch_id']);

        $validatedData['current_bid'] = $watch->price * 0.8; // Set the current bid to 80% of the watch price
        if ($request->hasFile('background_image')) {
            $validatedData['background_image'] = $this->imageService->uploadAndConvertToWebp(
                $request->file('background_image'),
                'auctions/background_images',
                2700,
                1500,
                100
            );
        }

        $validatedData['stream_url'] = "http://localhost:8080/hls/{$validatedData['stream_key']}.m3u8";

        $auction->update($validatedData);

        return response()->json(new AuctionResource($auction));
    }

    public function destroy($id)
    {
        // Delete an auction
        $auction = Auction::findOrFail($id);
        $auction->delete();

        return response()->json(['message' => 'Auction deleted successfully.']);
    }

    public function verify($id)
    {
        // Verify an auction
        $auction = Auction::findOrFail($id);
        $auction->verified = true;
        $auction->save();

        return response()->json(new AuctionResource($auction));
    }

    public function bid($id, Request $request)
    {
        $auction = Auction::findOrFail($id);

        if ($auction->stream_status !== 'live') {
            return response()->json([
                'message' => 'Bidding is only allowed during a live auction.',
            ], 403);
        }

        $minBid = $auction->current_bid + 1;

        $validated = $request->validate([
            'bid' => ['required', 'numeric', 'min:' . $minBid],
        ]);

        $auction->update([
            'current_bid' => $validated['bid'],
            'number_of_bids' => $auction->number_of_bids + 1,
            'winner_id' => $request->user()->id,
        ]);

        broadcast(new BidPlaced($auction))->toOthers();

        return response()->json(new AuctionResource($auction));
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
