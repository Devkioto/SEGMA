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
            'serial_number' => $this->serial_number,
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
            'in_auction'=> $this->auctions ? true : false,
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
}
