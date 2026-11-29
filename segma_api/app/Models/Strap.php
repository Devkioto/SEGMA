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

    protected $fillable = ['name', 'description', 'reference', 'material', 'color_name', 'color_hex', 'clasp', 'image'];

    protected $appends = ['image_url'];

    public function getImageUrlAttribute(): ?string
    {
        return $this->image ? app(ImageService::class)->getImagePath($this->image) : null;
    }

    public function watches()
    {
        return $this->belongsToMany(Watch::class, 'watch_strap')
            ->withPivot(['is_default', 'worn_image', 'sort_order'])
            ->withTimestamps();
    }
}
