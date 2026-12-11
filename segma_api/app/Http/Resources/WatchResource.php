<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WatchResource extends JsonResource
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
            'title' => $this->title,
            'subtitle' => $this->subTitle,
            'brand' => $this->brand,
            'price' => $this->price,
            'review' => $this->review,
            'color' => $this->color,
            'made_in' => $this->made_in,
            'warranty' => $this->warranty,
            'stock' => $this->stock,
            'release_date' => $this->release_date,
            'description' => $this->description,
            'main_img' => $this->main_img_url,
            // A member's serial number stays private (admins and the seller only)
            'serial_number' => $this->resource->isMemberListing() && !$this->canSeePrivate()
                ? null
                : $this->serial_number,
            // Who sells it: SEGMA, or a verified member
            'seller' => $this->resource->isMemberListing()
                ? [
                    'type' => 'member',
                    'name' => $this->seller
                        ? trim($this->seller->first_name . ' ' . mb_substr((string) $this->seller->last_name, 0, 1) . ($this->seller->last_name ? '.' : ''))
                        : 'Private seller',
                    'verified' => true, // only identity-verified members can list
                ]
                : ['type' => 'segma'],
            'listing_status' => $this->when($this->resource->isMemberListing() && $this->canSeePrivate(), fn () => $this->listing_status),
            'categories' => $this->categories->map(function ($category) {
                return [
                    'id' => $category->id,
                    'name' => $category->name,
                ];
            }),

            'case_materials' => $this->case_materials->map(function ($case_material) {
                return [
                    'material' => $case_material->material,
                    'id' => $case_material->id,
                ];
            }),
            'watch_images' => $this->watch_images->pluck('image_url'),
            'watch_videos' => $this->watch_videos->pluck('video_url'),
            'technical_data' => optional($this->technical_data)
                ->makeHidden(['id', 'watch_id', 'features', 'dial_color', 'created_at', 'updated_at']),
            'features' => $this->technical_data?->features
                ? explode(',', $this->technical_data->features)
                : [],
            'dial_color' => $this->technical_data?->dial_color,
            'gender' => $this->gender,
            'size' => $this->size,
            'quantity' => $this->quantity ?? 1,
            'in_auction' => (bool) $this->activeAuction(),
            // The auction this watch is in right now (shown on the site, not ended), if any
            'auction' => ($a = $this->activeAuction()) ? [
                'id' => $a->id,
                'stream_status' => $a->stream_status,
                'current_bid' => $a->current_bid,
                'starting_bid' => $a->starting_bid,
                'start_at' => $a->start_at,
                'ends_at' => $a->ends_at,
            ] : null,
            'is_exclusive' => (bool) $this->is_exclusive,
            'is_new_arrival' => (bool) $this->is_new_arrival,
            // Luxury-listing details
            'condition' => $this->condition,
            'box_papers' => $this->box_papers,
            'production_year' => $this->production_year,
            'movement_type' => $this->movement_type,
            'calibre' => $this->calibre,
            'limited_edition' => $this->limited_edition,
            'retail_price' => $this->retail_price,
            'status' => $this->status ?? 'published',
            // Watch without strap (transparent PNG) and compatible straps, default first
            'head_img' => $this->head_img_url,
            'straps' => $this->whenLoaded('straps', fn () => $this->straps->map(fn ($strap) => [
                'id' => $strap->id,
                'name' => $strap->name,
                'description' => $strap->description,
                'reference' => $strap->reference,
                'material' => $strap->material,
                'color_name' => $strap->color_name,
                'color_hex' => $strap->color_hex,
                'clasp' => $strap->clasp,
                'image' => $strap->image_url,
                'image_upper' => $strap->image_upper_url,
                'image_lower' => $strap->image_lower_url,
                'is_default' => (bool) $strap->pivot->is_default,
                'worn_image' => $strap->pivot->worn_image
                    ? app(\App\Services\ImageService::class)->getImagePath($strap->pivot->worn_image)
                    : null,
            ])->values()),
            // Set by the cart check: the strap the customer chose for this line
            'selected_strap' => $this->when(isset($this->selected_strap), fn () => $this->selected_strap),

        ];
    }

    private ?bool $canSeePrivateCache = null;

    /** Admins and the member selling this watch */
    private function canSeePrivate(): bool
    {
        if ($this->canSeePrivateCache === null) {
            $user = auth('sanctum')->user();
            $this->canSeePrivateCache = $user && (
                (int) $user->id === (int) $this->seller_id
                || \App\Models\Admin::where('email', $user->email)->exists()
            );
        }

        return $this->canSeePrivateCache;
    }

    private $activeAuctionCache = false;

    /** A visible auction for this watch that hasn't ended yet */
    private function activeAuction()
    {
        if ($this->activeAuctionCache === false) {
            $this->activeAuctionCache = collect($this->auctions)
                ->filter(fn ($a) => $a->verified
                    && $a->stream_status !== 'ended'
                    && (!$a->ends_at || now()->lt($a->ends_at)))
                ->sortBy('start_at')
                ->first();
        }

        return $this->activeAuctionCache;
    }
}
