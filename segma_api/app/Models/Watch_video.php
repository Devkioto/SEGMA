<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Watch_video extends Model
{
    protected $fillable = ['video_path'];

    public function watch () {
        return $this->belongsTo(Watch::class);
    }
}
