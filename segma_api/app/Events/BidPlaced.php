<?php

namespace App\Events;

use App\Http\Resources\UserResource;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class BidPlaced implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $auction;
    /**
     * Create a new event instance.
     */
    public function __construct($auction)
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

    public function broadcastwith()
    {
        return [
            'auction_id' => $this->auction->id,
            'current_bid' => $this->auction->current_bid,
            'number_of_bids' => $this->auction->number_of_bids,
            'winner' => [
                'full_name' => $this->auction->winner ? $this->auction->winner->first_name.' '.$this->auction->winner->last_name : null,
                'avatar' => $this->auction->winner ? $this->auction->winner->profile_img_url : null,
            ],
        ];
    }
}
