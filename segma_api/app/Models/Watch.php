<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Watch extends Model
{
    use HasFactory;
    protected $table = 'watches';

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
        'serial_number',
        'bracelet_material',
        'bracelet_clasp_type'

    ];

    public function categories()
    {
        return $this->belongsToMany(Category::class, 'category_watch', 'watch_id', 'category_id');
    }

    public function case_materials () {
        return $this->belongsToMany(CaseMaterial::class,'case_material_watch', 'watch_id', 'case_material_id');
    }

    public function watch_images () {
        return $this->hasMany(Watch_image::class);
    }

    public function watch_videos () {
        return $this->hasMany(Watch_video::class);
    }

    public function auctions () {
        return $this->hasMany(Auction::class);
    }

    public function technical_data () {
        return $this->hasOne(Technical_data::class);
    }

    public function orders () {
        return $this->belongsToMany(Order::class,'order_items','watch_id','order_id');
    }
}
