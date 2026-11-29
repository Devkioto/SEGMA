<?php

use App\Http\Controllers\Auth\SocialAuthController;
use App\Http\Controllers\Auth\VerifyEmailController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return ['Laravel' => app()->version()];
});

// Broadcasting auth (/broadcasting/auth) and channels are registered in
// bootstrap/app.php via withBroadcasting().

// Social authentication (needs the web session for the OAuth state)
Route::middleware('guest.custom')->group(function () {
    Route::get('/login/google', [SocialAuthController::class, 'redirectToGoogle']);
    Route::get('/login/google/callback', [SocialAuthController::class, 'handleGoogleCallback']);

    Route::get('/login/facebook', [SocialAuthController::class, 'redirectToFacebook']);
    Route::get('/login/facebook/callback', [SocialAuthController::class, 'handleFacebookCallback']);
});

// Email verification link (opened from the email, so it needs the web session
// to identify the logged-in user). The other auth/* routes live in api.php.
Route::get('/auth/verify-email/{id}/{hash}', VerifyEmailController::class)
    ->middleware(['auth.custom', 'signed', 'throttle:6,1'])
    ->name('verification.verify');
