<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WatchRating extends Model
{
    protected $fillable = ['watch_id', 'user_id', 'rating', 'comment'];

    protected $casts = ['rating' => 'integer'];

    public function watch()
    {
        return $this->belongsTo(Watch::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
