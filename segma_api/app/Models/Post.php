<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use App\Services\ImageService;

class Post extends Model
{
    use HasFactory;

    protected $fillable = ['title', 'description', 'watch_img', 'user_id' , 'likes'];
    protected $appends = ['watch_img_url'];
    protected $hidden = ['watch_img'];
    public function getWatchImgUrlAttribute()
    {
        return app(ImageService::class)->getImagePath($this->watch_img);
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

