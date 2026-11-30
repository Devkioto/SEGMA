<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** One bid placed on an auction (kept for history; admins can cancel a fake one). */
class Bid extends Model
{
    protected $fillable = [
        'auction_id', 'user_id', 'amount', 'previous_amount', 'ip', 'user_agent',
        'status', 'cancelled_by', 'cancelled_at', 'cancel_reason',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'previous_amount' => 'decimal:2',
        'cancelled_at' => 'datetime',
    ];

    public function auction()
    {
        return $this->belongsTo(Auction::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }
}
