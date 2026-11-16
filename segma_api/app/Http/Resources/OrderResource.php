<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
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
            'user' => new UserResource($this->whenLoaded('user')), // Assuming user is a relationship
            'status' => $this->status,
            'fulfillment_status' => $this->fulfillment_status,
            'shipping_address' => $this->shipping_address,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'watches' => WatchResource::collection($this->watches), // Assuming watches is a relationship
            'payment' => $this->payment, // Assuming payment is a relationship
            'items' => $this->watches->map(function ($watch) {
                return [
                    'id' => $watch->id,
                    'title' => $watch->title,
                    'main_img' => $watch->main_img_url,
                    'quantity' => $watch->pivot->quantity,
                    'price' => $watch->pivot->price,
                ];
            }),
            'total_price' => $this->watches->sum(function ($watch) {
                return $watch->pivot->price; // Assuming price is stored in pivot table
            }),
        ];
    }
}
