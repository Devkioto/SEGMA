<?php

namespace App\Models;

use App\Services\ImageService;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Watch extends Model
{
    use HasFactory;

    protected $table = 'watches';

    /** Max watches per homepage showcase section (Exclusive / New Arrivals). */
    public const SHOWCASE_LIMIT = 10;

    protected $fillable = [
        'title',
        'subTitle',
        'brand',
        'price',
        'review',
        'color',
        'made_in',
        'warranty',
        'stock',
        'release_date',
        'description',
        'main_img',
        'gender',
        'serial_number',
        'size',
        'is_exclusive',
        'is_new_arrival',
        // Luxury-listing details
        'condition',
        'box_papers',
        'production_year',
        'movement_type',
        'calibre',
        'limited_edition',
        'retail_price',
        'status',
    ];

    protected $casts = [
        'is_exclusive' => 'boolean',
        'is_new_arrival' => 'boolean',
        'production_year' => 'integer',
    ];

    protected $appends = ['main_img_url'];


    public function getMainImgUrlAttribute()
    {
        return app(ImageService::class)->getImagePath($this->main_img);
    }


    public function categories()
    {
        return $this->belongsToMany(Category::class, 'category_watch', 'watch_id', 'category_id');
    }

    public function case_materials()
    {
        return $this->belongsToMany(CaseMaterial::class, 'case_material_watch', 'watch_id', 'case_material_id');
    }

    public function watch_images()
    {
        return $this->hasMany(Watch_image::class);
    }

    public function watch_videos()
    {
        return $this->hasMany(Watch_video::class);
    }

    public function auctions()
    {
        return $this->hasMany(Auction::class);
    }

    public function technical_data()
    {
        return $this->hasOne(Technical_data::class);
    }

    public function orders()
    {
        return $this->belongsToMany(Order::class, 'order_items', 'watch_id', 'order_id');
    }
}
