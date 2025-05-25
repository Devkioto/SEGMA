<?php

use App\Http\Controllers\CaseMaterialController;
use App\Http\Controllers\CategorieController;
use App\Http\Controllers\WatchController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AIController;
use App\Http\Controllers\AuctionController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\MessageController;
use Illuminate\Support\Facades\Broadcast;

Route::middleware(['auth:sanctum'])->get(
    '/user',
    function (Request $request) {
        $user = $request->user();
        return response()->json([
            'user' => [
                'id' => $user->id,
                'first_name' => $user->first_name,
                'email' => $user->email,
                'profile_img' => $user->profile_img_url,
            ],
            'message' => 'Successfully logged in',
        ]);
    }
);
Route::group(['middleware' => ['auth:sanctum']], function () {

    Route::get('/watches', [WatchController::class, 'index']);
    Route::get('/watches/{id}', [WatchController::class, 'show']);
    Route::post('/ask', [AIController::class, 'ask']);

    Route::get('categories', [CategorieController::class, 'index']);
    Route::get('case_materials', [CaseMaterialController::class, 'index']);
    Route::post('case_materials', [CaseMaterialController::class, 'store']);
    Route::post('/watches', [WatchController::class, 'store']);
    Route::get('/watches/{id}', [WatchController::class, 'show']);
    Route::put('/watches/{id}', [WatchController::class, 'update']);
    Route::delete('/watches/{id}', [WatchController::class, 'destroy']);
    Route::post('/cart/verify', [CartController::class, 'verify']);
    Route::get('auctions', [AuctionController::class, 'index']);
    Route::post('auctions', [AuctionController::class, 'store'])->middleware('watch.not.in.auction');
    Route::post('auctions/{id}/bid', [AuctionController::class, 'bid']);
    Route::post('auctions/{id}/verify', [AuctionController::class, 'verify']);
    Route::get('auctions/top', [AuctionController::class, 'top_auctions']);
    Route::get('auctions/{id}', [AuctionController::class, 'show']);

    Route::get('/auctions/{auction}/messages', [MessageController::class, 'index']);
    Route::post('/messages', [MessageController::class, 'store']);
});
