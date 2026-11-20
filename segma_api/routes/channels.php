<?php

use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Log;

Broadcast::channel('auction.{auctionId}', function ($user, $auctionId) {
    Log::info('Broadcast auth:', ['user_id' => $user->id ?? null, 'auctionId' => $auctionId]);
    return true;
});

// Private per-user channel for real-time notifications
Broadcast::channel('user.{userId}', function ($user, $userId) {
    return (int) $user->id === (int) $userId;
});

