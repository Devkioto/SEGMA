<?php

namespace App\Events;

use App\Http\Resources\AuctionResource;
use App\Models\Auction;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class AuctionEnded implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;
    public $auction;
    /**
     * Create a new event instance.
     */
    public function __construct(Auction $auction)
    {
        $this->auction = $auction;
    }

    /**
     * Get the channels the event should broadcast on.
     *
     * @return array<int, \Illuminate\Broadcasting\Channel>
     */
    public function broadcastOn()
    {
        return new Channel('auction.' . $this->auction->id);
    }

    public function broadcastWith()
    {
        $this->auction->loadMissing(['watch', 'winner']);

        return [
            'message' => 'Auction has ended',
            'auction' => (new AuctionResource($this->auction))->resolve(),
            'auction_id' => $this->auction->id,
            'hight_price' => $this->auction->current_bid,
            'bid_number' => $this->auction->number_of_bids,
            'winner' => [
                'full_name' => $this->auction->winner ? $this->auction->winner->first_name . ' ' . $this->auction->winner->last_name : null,
                'avatar' => $this->auction->winner ? $this->auction->winner->profile_img_url : null,
            ],
        ];
    }
}
