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
        $streamUrl = $this->stream_url;
        if ($this->stream_key) {
            $streamUrl =
                rtrim(config('streaming.hls_base_url'), '/') .
                "/{$this->stream_key}/index.m3u8";
        }

        return [
            'id' => $this->id,
            'watch_id' => $this->watch_id,
            'current_bid' => $this->current_bid,
            'starting_bid' => $this->starting_bid,
            'min_bid_increment' => $this->min_bid_increment,
            'number_of_bids' => $this->number_of_bids,
            'max_raise' => $this->resource->maxRaise(),
            'background_image_url' => $this->background_image_url,
            'start_at'=> $this->start_at,
            'ends_at' => $this->ends_at,
            'stream_url' => $streamUrl,
            'stream_status' => $this->stream_status,
            'verified' => $this->verified ? true : false,
            'watch' => new WatchResource($this->whenLoaded('watch')),
            // Public: only a display name and photo of the leading bidder / winner
            // (full details are for admins only, see AuctionController::adminPayload)
            'winner' => $this->winner_id && $this->relationLoaded('winner') && $this->winner ? [
                'id' => $this->winner->id,
                'display_name' => trim($this->winner->first_name . ' ' . ($this->winner->last_name ? mb_substr($this->winner->last_name, 0, 1) . '.' : '')),
                'avatar' => $this->winner->profile_img_url,
            ] : null,
        ];
    }
}
