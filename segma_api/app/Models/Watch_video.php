<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Watch_video extends Model
{
    use HasFactory;
    protected $fillable = ['watch_id','video_path'];

    public function watch () {
        return $this->belongsTo(Watch::class);
    }
}
