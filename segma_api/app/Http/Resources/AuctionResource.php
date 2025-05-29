<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AuctionResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'watch_id' => $this->watch_id,
            'current_bid' => $this->current_bid,
            'number_of_bids' => $this->number_of_bids,
            'background_image_url' => $this->background_image_url,
            'start_at'=> $this->start_at,
            'ends_at' => $this->ends_at,
            'stream_url' => $this->stream_url,
            'stream_key' => $this->stream_key,
            'stream_status' => $this->stream_status,
            'verified' => $this->verified ? true : false,
            'watch' => new WatchResource($this->whenLoaded('watch')),
            'winner' => $this->winner_id ? new UserResource($this->whenLoaded('winner')) : null,
        ];
    }
}
