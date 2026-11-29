<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Testing\Fluent\Concerns\Has;

class Category extends Model
{
    use HasFactory;
    // A category is a watch collection (De Ville, Seamaster, ...) owned by a brand.
    protected $fillable = ['name', 'description', 'brand_id'];

    public function watches()
    {
        return $this->belongsToMany(Watch::class, 'category_watch', 'category_id', 'watch_id');
    }

    public function brand()
    {
        return $this->belongsTo(Brand::class);
    }

}
