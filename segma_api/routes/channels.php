<?php

use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Log;

Broadcast::channel('auction.{auctionId}', function ($user, $auctionId) {
    Log::info('Broadcast auth:', ['user_id' => $user->id ?? null, 'auctionId' => $auctionId]);
    return true;
});

