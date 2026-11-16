<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Auction extends Model
{
    protected $fillable = [
        'watch_id', 
        'current_bid', 
        'starting_bid',
        'min_bid_increment',
        'background_image', 
        'number_of_bids', 
        'start_at', 
        'ends_at', 
        'verified', 
        'stream_url', 
        'stream_key',
        'stream_status', 
        'winner_id'];
    
    protected $appends = ['background_image_url'];

    protected $hidden = ['background_image'];

    protected $casts = [
        'start_at' => 'datetime',
        'ends_at' => 'datetime',
        'verified' => 'boolean',
    ];

    public function getBackgroundImageUrlAttribute()
    {
        return $this->background_image ? asset('storage/' . $this->background_image) : null;
    }

    public function watch()
    {
        return $this->belongsTo(Watch::class);
    }

    public function winner()
    {
        return $this->belongsTo(User::class, 'winner_id');
    }

    public function messages()
    {
        return $this->hasMany(Message::class);
    }
}
