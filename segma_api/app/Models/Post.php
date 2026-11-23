<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use App\Services\ImageService;

class Post extends Model
{
    use HasFactory;

    protected $fillable = ['title', 'description', 'brand', 'watch_img', 'watch_img_2', 'watch_img_3', 'user_id', 'likes'];
    protected $appends = ['watch_img_url', 'watch_img_2_url', 'watch_img_3_url'];
    protected $hidden = ['watch_img', 'watch_img_2', 'watch_img_3'];

    public function getWatchImgUrlAttribute()
    {
        return app(ImageService::class)->getImagePath($this->watch_img);
    }

    public function getWatchImg2UrlAttribute()
    {
        return $this->watch_img_2 ? app(ImageService::class)->getImagePath($this->watch_img_2) : null;
    }

    public function getWatchImg3UrlAttribute()
    {
        return $this->watch_img_3 ? app(ImageService::class)->getImagePath($this->watch_img_3) : null;
    }
    
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function comments()
    {
        return $this->hasMany(PostComment::class);
    }

    public function likers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'post_likes')->withTimestamps();
    }
};

