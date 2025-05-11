<?php

namespace App\Models;

use App\Services\ImageService;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Watch_video extends Model
{
    use HasFactory;
    protected $fillable = ['watch_id','video_path'];
    protected $appends = [
        'video_url'
    ];
    public function getVideoUrlAttribute()
    {
        return app(ImageService::class)->getImagePath($this->video_path);
    }

    public function watch () {
        return $this->belongsTo(Watch::class);
    }
}
