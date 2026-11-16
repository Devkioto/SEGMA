<?php

namespace App\Http\Controllers;

use App\Events\MessageSent;
use App\Http\Resources\MessageResource;
use App\Models\Message;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class MessageController extends Controller
{
    public function index($auctionId)
    {
        $messages = Message::with('user')
            ->where('auction_id', $auctionId)
            ->orderBy('created_at')
            ->get();

        return response()->json(MessageResource::collection($messages)->resolve());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'content' => 'required|string',
            'auction_id' => 'required|exists:auctions,id',
        ]);

        $message = Message::create([
            'user_id' =>     Auth::id(),
            'auction_id' => $validated['auction_id'],
            'content' => $validated['content'],
        ]);

        broadcast(new MessageSent($message->load('user')))->toOthers();

        return response()->json(
            (new MessageResource($message->load('user')))->resolve()
        );
    }
}
