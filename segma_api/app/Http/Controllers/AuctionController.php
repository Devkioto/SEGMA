<?php

namespace App\Http\Controllers;

use App\Events\BidPlaced;
use App\Http\Resources\AuctionResource;
use App\Models\Auction;
use App\Models\Watch;
use App\Services\ImageService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class AuctionController extends Controller
{
    public function __construct(private ImageService $imageService)
    {
        //
    }

    public function index()
    {
        // Fetch all auctions
        $auctions = Auction::where('verified', 1)->with('watch')->get();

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

        $auctions = Auction::where('verified', 1)->with('watch')->orderBy('current_bid', 'desc')->get();

        return response()->json(AuctionResource::collection($auctions));
    }

    public function store(Request $request)
    {
        // Validate and create a new auction
        $validatedData = $request->validate([
            'watch_id' => 'required|exists:watches,id',
            'start_at' => 'required|date',
            'ends_at' => 'required|date|after:start_at',
            'stream_url' => 'nullable|url',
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
            'stream_url' => 'nullable|url',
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
}
