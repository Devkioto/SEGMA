<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'stripe_id',
        'amount',
        'currency',
        'status',
        'email',
        'billing_name',
        'billing_address',
        'data',
        'order_id'
    ];

    protected $casts = [
        'data' => 'array',
        'amount' => 'integer'
    ];

    // Relationship to user
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // Relationship to order (if you have orders)
    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    // Helper to format amount (cents to dollars)
    public function getAmountInDollarsAttribute()
    {
        return number_format($this->amount / 100, 2);
    }
}