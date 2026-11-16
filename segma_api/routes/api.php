<?php

use App\Http\Controllers\CaseMaterialController;
use App\Http\Controllers\CategorieController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\WatchController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AIController;
use App\Http\Controllers\AuctionController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\UserController;
use App\Http\Resources\UserResource;
use Illuminate\Support\Facades\Broadcast;

// Auth routes
require __DIR__ . '/auth.php';

Route::middleware(['auth:sanctum'])->get(
    '/user',
    function (Request $request) {
        $user = $request->user();
        return response()->json(new UserResource($user));
    }
);

Route::get('/watches', [WatchController::class, 'index']);
Route::get('/watches/{id}', [WatchController::class, 'show']);
Route::get('/ask/status', [AIController::class, 'status']);
Route::post('/ask', [AIController::class, 'ask']);
Route::post('/cart/verify', [CartController::class, 'verify']);
Route::get('categories', [CategorieController::class, 'index']);
Route::get('case_materials', [CaseMaterialController::class, 'index']);
Route::get('auctions', [AuctionController::class, 'index']);
Route::get('auctions/top', [AuctionController::class, 'top_auctions']);
Route::get('/posts', [PostController::class, 'index']);

Route::get('/health', HealthController::class);

Route::post('/stripe/webhook', [PaymentController::class, 'handleWebhook']);

Route::group(['middleware' => ['auth:sanctum']], function () {
    Route::post('categories', [CategorieController::class, 'store']);
    Route::post('case_materials', [CaseMaterialController::class, 'store']);
    Route::get('/users', [UserController::class, 'index']);
    Route::post('/watches', [WatchController::class, 'store']);
    Route::put('watches/{id}', [WatchController::class, 'update']);
    Route::delete('/watches/{id}', [WatchController::class, 'destroy']);
    Route::delete('/users/{user}', [UserController::class, 'destroy']);
    Route::post('auctions/{id}/bid', [AuctionController::class, 'bid']);
    Route::get('auctions/{id}', [AuctionController::class, 'show']);
    Route::get('/auctions/{auction}/messages', [MessageController::class, 'index']);
    Route::post('/messages', [MessageController::class, 'store']);
    Route::middleware('admin')->group(function () {
        Route::post('auctions', [AuctionController::class, 'store'])->middleware('watch.not.in.auction');
        Route::post('auctions/{id}/verify', [AuctionController::class, 'verify']);
        Route::post('auctions/{id}/start', [AuctionController::class, 'setAuctionStreamLive']);
        Route::post('auctions/{id}/end', [AuctionController::class, 'end']);
        Route::put('auctions/{id}', [AuctionController::class, 'update']);
    });
    Route::post('/posts', [PostController::class, 'store']);
    Route::post('/posts/{post}/like', [PostController::class, 'like']);
    Route::get('/user/posts', [PostController::class, 'userPosts']);
    Route::get('/users/{userId}/posts', [PostController::class, 'getUserPosts']);
    Route::delete('/posts/{post}', [PostController::class, 'destroy']);
    // Comments
    Route::post('/posts/{post}/comments', [PostController::class, 'addComment']);
    Route::put('/posts/{post}/comments/{comment}', [PostController::class, 'updateComment']);
    Route::delete('/posts/{post}/comments/{comment}', [PostController::class, 'deleteComment']);

    // ----------------------
    Route::post('/orders', [OrderController::class, 'createOrder']);
    Route::put('/orders/{order}/complete', [OrderController::class, 'completeOrder']);
    Route::get('/user/orders', [OrderController::class, 'getUserOrders']);

    Route::post('/payment/intent', [PaymentController::class, 'createIntent']);
    Route::post('/payment/confirm', [PaymentController::class, 'confirmPayment']);
});

