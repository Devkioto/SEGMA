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
                    'strap' => $this->strapLabel($watch->pivot->strap_id ?? null),
                ];
            }),
            'total_price' => $this->watches->sum(function ($watch) {
                return $watch->pivot->price; // Assuming price is stored in pivot table
            }),
            // What the buyer pays: items + VAT
            'total' => round($this->watches->sum(fn ($watch) => $watch->pivot->price) * (1 + \App\Services\CheckoutService::VAT_RATE), 2),
        ];
    }

    private function strapLabel(?int $strapId): ?string
    {
        if (!$strapId) {
            return null;
        }
        static $cache = [];
        if (!array_key_exists($strapId, $cache)) {
            $strap = \App\Models\Strap::find($strapId);
            $cache[$strapId] = $strap ? ($strap->description ?: $strap->name) : null;
        }

        return $cache[$strapId];
    }
}
