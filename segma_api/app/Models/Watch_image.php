<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Watch_image extends Model
{
    protected $fillable = ['image_path'];

    public function watch () {
        return $this->belongsTo(Watch::class);
    }
}
