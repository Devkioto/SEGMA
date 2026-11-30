<?php

namespace App\Events;

use App\Http\Resources\AuctionResource;
use App\Models\Auction;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * An admin changed an auction (e.g. extended its end time). Viewers on the
 * auction page receive the fresh auction so their countdown updates.
 */
class AuctionUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public Auction $auction)
    {
    }

    public function broadcastOn()
    {
        return new Channel('auction.' . $this->auction->id);
    }

    public function broadcastWith()
    {
        return [
            'message' => 'Auction updated',
            'auction' => new AuctionResource($this->auction),
        ];
    }
}
