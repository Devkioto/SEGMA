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
        'head_img',
        // Member listings (NULL = sold by SEGMA)
        'seller_id',
        'listing_status',
        'listing_note',
        'listing_reviewed_at',
        'payout_amount',
        'payout_status',
        'paid_out_at', // watch without strap (transparent PNG)
    ];

    protected $casts = [
        'is_exclusive' => 'boolean',
        'is_new_arrival' => 'boolean',
        'production_year' => 'integer',
        'listing_reviewed_at' => 'datetime',
        'paid_out_at' => 'datetime',
    ];

    /** The member selling this watch (null = sold by SEGMA). */
    public function seller()
    {
        return $this->belongsTo(User::class, 'seller_id');
    }

    /** True for a watch a member listed (even if their account is gone). */
    public function isMemberListing(): bool
    {
        return $this->listing_status !== null;
    }

    /** What the member receives when it sells: price minus SEGMA's commission. */
    public static function payoutFor(float $price): float
    {
        $commission = (float) config('services.marketplace.commission_percent', 10);
        return round($price * (1 - $commission / 100), 2);
    }

    protected $appends = ['main_img_url'];


    public function getMainImgUrlAttribute()
    {
        return app(ImageService::class)->getImagePath($this->main_img);
    }


    public function getHeadImgUrlAttribute(): ?string
    {
        return $this->head_img ? app(ImageService::class)->getImagePath($this->head_img) : null;
    }

    /** Compatible straps (default first, then in the chosen order). */
    public function straps()
    {
        return $this->belongsToMany(Strap::class, 'watch_strap')
            ->withPivot(['is_default', 'worn_image', 'sort_order'])
            ->withTimestamps()
            ->orderByDesc('watch_strap.is_default')
            ->orderBy('watch_strap.sort_order');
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
