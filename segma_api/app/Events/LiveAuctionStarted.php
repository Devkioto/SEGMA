<?php

namespace App\Events;

use App\Http\Resources\AuctionResource;
use App\Models\Auction;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class LiveAuctionStarted implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $auctions;
    /**
     * Create a new event instance.
     */
    public function __construct(Auction $auction)
    {
        $this->auctions = $auction;
    }
   

    /**
     * Get the channels the event should broadcast on.
     *
     * @return array<int, \Illuminate\Broadcasting\Channel>
     */
    public function broadcastOn()
    {
        return new Channel('auction.' . $this->auctions->id);
    }

    public function broadcastWith()
    {
        return [
            'message' => 'Live auction has started',
            'auction' => new AuctionResource($this->auctions),
        ];
    }
}
