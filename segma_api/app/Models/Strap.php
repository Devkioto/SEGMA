<?php

namespace App\Models;

use App\Services\ImageService;
use Illuminate\Database\Eloquent\Model;

/**
 * A strap or bracelet in the strap library. Linked to compatible watches via
 * watch_strap (with is_default, worn_image, sort_order on the link).
 */
class Strap extends Model
{
    public const MATERIALS = ['leather', 'alligator', 'rubber', 'fabric', 'steel', 'gold', 'titanium', 'ceramic', 'other'];
    public const CLASPS = ['pin_buckle', 'folding_clasp', 'deployant', 'other'];

    protected $fillable = ['name', 'description', 'reference', 'material', 'color_name', 'color_hex', 'clasp', 'image', 'image_upper', 'image_lower'];

    protected $appends = ['image_url', 'image_upper_url', 'image_lower_url'];

    private function url(?string $path): ?string
    {
        return $path ? app(ImageService::class)->getImagePath($path) : null;
    }

    public function getImageUrlAttribute(): ?string
    {
        return $this->url($this->image);
    }

    /** Upper piece (12 o'clock), transparent, same canvas as the watch head image */
    public function getImageUpperUrlAttribute(): ?string
    {
        return $this->url($this->image_upper);
    }

    /** Lower piece (6 o'clock, with the holes), transparent, same canvas as the watch head image */
    public function getImageLowerUrlAttribute(): ?string
    {
        return $this->url($this->image_lower);
    }

    public function watches()
    {
        return $this->belongsToMany(Watch::class, 'watch_strap')
            ->withPivot(['is_default', 'worn_image', 'sort_order'])
            ->withTimestamps();
    }
}
