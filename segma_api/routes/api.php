<?php

use App\Http\Controllers\BrandController;
use App\Http\Controllers\StrapController;
use App\Http\Controllers\CaseMaterialController;
use App\Http\Controllers\CategorieController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\WatchController;
use App\Http\Controllers\WatchRatingController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AIController;
use App\Http\Controllers\AuctionController;
use App\Http\Controllers\AdminDashboardController;
use App\Http\Controllers\AdminActivityController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\EmailVerificationNotificationController;
use App\Http\Controllers\Auth\NewPasswordController;
use App\Http\Controllers\Auth\PasswordResetLinkController;
use App\Http\Controllers\Auth\RegisteredUserController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\IdentityVerificationController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ProMembershipController;
use App\Http\Resources\UserResource;
use Illuminate\Support\Facades\Broadcast;

// Auth routes (/api/auth/*). OAuth and the email verification link are in web.php.
Route::prefix('auth')->group(function () {
    Route::post('/register', [RegisteredUserController::class, 'store'])
        ->middleware('guest.custom')
        ->name('register');

    Route::post('/login', [AuthenticatedSessionController::class, 'store'])
        ->middleware('guest.custom')
        ->name('login');

    Route::post('/forgot-password', [PasswordResetLinkController::class, 'store'])
        ->middleware('guest.custom')
        ->name('password.email');

    Route::post('/reset-password', [NewPasswordController::class, 'store'])
        ->middleware('guest_or_google')
        ->name('password.store');

    Route::post('/email/verification-notification', [EmailVerificationNotificationController::class, 'store'])
        ->middleware(['auth.custom', 'throttle:6,1'])
        ->name('verification.send');

    Route::post('/logout', [AuthenticatedSessionController::class, 'destroy'])
        ->middleware('auth.custom')
        ->name('logout');
});

Route::middleware(['auth:sanctum'])->get(
    '/user',
    function (Request $request) {
        $user = $request->user();
        return response()->json(new UserResource($user));
    }
);

Route::get('/watches', [WatchController::class, 'index']);
Route::get('/watches/{id}', [WatchController::class, 'show']);
Route::get('/watches/{id}/ratings', [WatchRatingController::class, 'index'])->whereNumber('id');
Route::get('/ask/status', [AIController::class, 'status']);
Route::post('/ask', [AIController::class, 'ask'])->middleware('throttle:30,1');
Route::post('/cart/verify', [CartController::class, 'verify']);
Route::get('categories', [CategorieController::class, 'index']);
Route::get('brands', [BrandController::class, 'index']);
Route::get('case_materials', [CaseMaterialController::class, 'index']);
Route::get('auctions', [AuctionController::class, 'index']);
Route::get('auctions/top', [AuctionController::class, 'top_auctions']);
Route::get('/posts', [PostController::class, 'index']);

Route::get('/health', HealthController::class);

Route::post('/stripe/webhook', [PaymentController::class, 'handleWebhook']);

Route::group(['middleware' => ['auth:sanctum']], function () {
    Route::post('auctions/{id}/bid', [AuctionController::class, 'bid']);
    // Only verified buyers of the watch (checked in the controller)
    Route::post('/watches/{id}/ratings', [WatchRatingController::class, 'store'])->whereNumber('id')->middleware('throttle:10,1');
    Route::get('identity-verification', [IdentityVerificationController::class, 'mine']);
    // Members selling their own watches (identity check required to create)
    Route::get('/my/listings', [\App\Http\Controllers\MemberListingController::class, 'mine']);
    Route::post('/my/listings', [\App\Http\Controllers\MemberListingController::class, 'store'])->middleware('throttle:10,60');
    Route::patch('/my/listings/{id}/price', [\App\Http\Controllers\MemberListingController::class, 'updatePrice'])->whereNumber('id')->middleware('throttle:20,1');
    Route::post('/my/listings/{id}/withdraw', [\App\Http\Controllers\MemberListingController::class, 'withdraw'])->whereNumber('id');
    // The user's own account
    Route::patch('/user/profile', [\App\Http\Controllers\AccountController::class, 'update'])->middleware('throttle:20,1');
    Route::post('/user/avatar', [\App\Http\Controllers\AccountController::class, 'updateAvatar'])->middleware('throttle:10,1');
    Route::put('/user/password', [\App\Http\Controllers\AccountController::class, 'updatePassword'])->middleware('throttle:6,1');
    Route::post('identity-verification', [IdentityVerificationController::class, 'store'])->middleware('throttle:5,60');
    Route::get('auctions/{id}', [AuctionController::class, 'show']);
    Route::get('/auctions/{auction}/messages', [MessageController::class, 'index']);
    Route::post('/messages', [MessageController::class, 'store']);
    Route::middleware('admin')->group(function () {
        Route::post('/watches', [WatchController::class, 'store']);
        Route::put('watches/{id}', [WatchController::class, 'update']);
        Route::patch('watches/{id}/showcase', [WatchController::class, 'updateShowcase']);
        Route::get('admin/watches/showcase', [WatchController::class, 'showcaseSummary']);
        Route::delete('/watches/{id}', [WatchController::class, 'destroy']);
        Route::get('/users', [UserController::class, 'index']);
        Route::delete('/users/{user}', [UserController::class, 'destroy']);
        Route::patch('admin/users/{user}/pro', [UserController::class, 'setPro']);
        Route::get('admin/dashboard', [AdminDashboardController::class, 'stats']);
        Route::get('admin/activity', [AdminActivityController::class, 'index']);
        Route::get('admin/auctions', [AuctionController::class, 'adminIndex']);
        Route::get('admin/orders', [OrderController::class, 'adminIndex']);
        Route::patch('admin/orders/{order}/fulfillment', [OrderController::class, 'updateFulfillment']);
        Route::post('admin/categories', [CategorieController::class, 'store']);
        Route::delete('admin/categories/{category}', [CategorieController::class, 'destroy']);
        Route::patch('admin/categories/{category}', [CategorieController::class, 'update']);
        Route::get('admin/straps', [StrapController::class, 'index']);
        Route::post('admin/straps', [StrapController::class, 'store']);
        Route::put('admin/straps/{strap}', [StrapController::class, 'update']); // send as POST + _method=PUT for files
        Route::delete('admin/straps/{strap}', [StrapController::class, 'destroy']);
        Route::post('admin/brands', [BrandController::class, 'store']);
        Route::delete('admin/brands/{brand}', [BrandController::class, 'destroy']);
        Route::post('admin/case-materials', [CaseMaterialController::class, 'store']);
        Route::delete('admin/case-materials/{caseMaterial}', [CaseMaterialController::class, 'destroy']);
        Route::get('admin/posts', [PostController::class, 'adminIndex']);
        Route::delete('admin/posts/{post}', [PostController::class, 'destroy']);
        Route::delete('admin/posts/{post}/comments/{comment}', [PostController::class, 'deleteComment']);
        Route::post('auctions', [AuctionController::class, 'store'])->middleware('watch.not.in.auction');
        Route::post('auctions/{id}/verify', [AuctionController::class, 'verify']);
        Route::post('auctions/{id}/start', [AuctionController::class, 'setAuctionStreamLive']);
        Route::post('auctions/{id}/end', [AuctionController::class, 'end']);
        Route::put('auctions/{id}', [AuctionController::class, 'update']);
        Route::get('admin/auctions/{id}', [AuctionController::class, 'adminShow']);
        Route::patch('admin/auctions/{id}', [AuctionController::class, 'adminUpdate']); // send as POST + _method=PATCH for files
        Route::patch('admin/auctions/{id}/visibility', [AuctionController::class, 'setVisibility']);
        Route::delete('admin/auctions/{id}', [AuctionController::class, 'destroy']);
        Route::get('admin/auctions/{id}/bids', [AuctionController::class, 'adminBids']);
        Route::post('admin/auctions/{id}/bids/{bid}/cancel', [AuctionController::class, 'cancelBid']);
        Route::patch('admin/users/{user}/bidding-limit', [UserController::class, 'setBiddingLimit']);
        Route::get('admin/listings', [\App\Http\Controllers\MemberListingController::class, 'adminIndex']);
        Route::patch('admin/listings/{id}', [\App\Http\Controllers\MemberListingController::class, 'review'])->whereNumber('id');
        Route::post('admin/listings/{id}/paid-out', [\App\Http\Controllers\MemberListingController::class, 'markPaidOut'])->whereNumber('id');
        Route::get('admin/identity-verifications', [IdentityVerificationController::class, 'adminIndex']);
        Route::get('admin/identity-verifications/{verification}', [IdentityVerificationController::class, 'adminShow']);
        Route::get('admin/identity-verifications/{verification}/document/{file}', [IdentityVerificationController::class, 'document'])
            ->whereIn('file', ['front', 'back', 'selfie']);
        Route::patch('admin/identity-verifications/{verification}', [IdentityVerificationController::class, 'review']);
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
    Route::post('/checkout/quote', [OrderController::class, 'checkoutQuote']);
    Route::post('/checkout', [OrderController::class, 'checkout'])->middleware('throttle:10,1');
    Route::get('/user/orders', [OrderController::class, 'getUserOrders']);

    Route::post('/payment/confirm', [PaymentController::class, 'confirmPayment']);

    // Notifications
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::get('/notifications/history', [NotificationController::class, 'history']);
    Route::get('/notifications/preferences', [NotificationController::class, 'preferences']);
    Route::put('/notifications/preferences', [NotificationController::class, 'updatePreferences']);
    Route::patch('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::patch('/notifications/{id}/read', [NotificationController::class, 'markRead']);
    Route::delete('/notifications/{id}', [NotificationController::class, 'destroy']);

    // Pro membership
    Route::post('/pro/intent', [ProMembershipController::class, 'createIntent']);
    Route::post('/pro/confirm', [ProMembershipController::class, 'confirm']);
});

