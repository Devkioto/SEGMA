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
            'subtitle' => $this->subtitle,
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
            'bracelet_material' => $this->bracelet_material,
            'bracelet_clasp_type' => $this->bracelet_clasp_type,
            'categories' => $this->categories->map(function ($category) {
                return [
                    'id' => $category->id,
                    'name' => $category->name,
                ];
            }),

            'case_materials' => $this->case_materials->pluck('name'),
            'watch_images' => $this->watch_images->pluck('image_url'),
            'watch_videos' => $this->watch_videos->pluck('video_url'),
            'technical_data' => optional($this->technical_data)
                ->makeHidden(['id', 'watch_id', 'created_at', 'updated_at']),
        ];
    }
}
