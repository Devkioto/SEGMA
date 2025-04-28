<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Auction extends Model
{
    protected $guarded = ['id'];

    public function watch()
    {
        return $this->belongsTo(Watch::class);
    }
}
