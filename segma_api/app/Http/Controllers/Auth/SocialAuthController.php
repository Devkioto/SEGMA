<?php

namespace App\Http\Controllers\Auth;

use Laravel\Socialite\Facades\Socialite;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use App\Http\Controllers\Controller;
use App\Mail\WelcomeMail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;

class SocialAuthController extends Controller
{

    public function redirectToGoogle()
    {
        return Socialite::driver('google')->redirect();
    }

    public function handleGoogleCallback()
    {
        $googleUser = Socialite::driver('google')->user();

        $user = User::updateOrCreate(
            ['email' => $googleUser->getEmail()],
            [
                'first_name' => $googleUser->getName(),
                'google_id' => $googleUser->getId(),
                'profile_img' => $googleUser->getAvatar(),
                'email_verified_at' => now(), // Mark email as verified
            ]
        );

        if ($user->password === null) {
            try {
                Password::sendResetLink(['email' => $user->email]);
                cookie()->queue(cookie('reset_email_sent', true, 5));
            } catch (\Throwable $e) {
                Log::warning('Google login: failed to send reset link - ' . $e->getMessage());
            }
        }
        if ($user->wasRecentlyCreated) {
            try {
                Mail::to($user->email)->send(new WelcomeMail($user));
            } catch (\Throwable $e) {
                Log::warning('Google login: failed to send welcome email - ' . $e->getMessage());
            }
        }

        Auth::login($user);

        cookie()->queue(cookie('socialAuth', true, 5)); // expires in 5 minutes

        // You can include the id, name, email, and other basic profile info
        return redirect(config('app.frontend_url'));
    }

    public function redirectToFacebook()  {
        return Socialite::driver(('facebook'))->redirect();
    }

    public function handleFacebookCallback() {
        $facebookUser = Socialite::driver('facebook')->user();

        $user = User::updateOrCreate(
            ['email' => $facebookUser->getEmail()],
            [
                'first_name' => $facebookUser->getName(),
                'facebook_id' => $facebookUser->getId(),
                'profile_img' => $facebookUser->getAvatar(),
                'email_verified_at' => now(), // Mark email as verified
            ]
        );

        if ($user->password === null) {
            try {
                Password::sendResetLink(['email' => $user->email]);
                cookie()->queue(cookie('reset_email_sent', true, 5));
            } catch (\Throwable $e) {
                Log::warning('Facebook login: failed to send reset link - ' . $e->getMessage());
            }
        }
        if ($user->wasRecentlyCreated) {
            try {
                Mail::to($user->email)->send(new WelcomeMail($user));
            } catch (\Throwable $e) {
                Log::warning('Facebook login: failed to send welcome email - ' . $e->getMessage());
            }
        }

        Auth::login($user);

        cookie()->queue(cookie('socialAuth', true, 5)); // expires in 5 minutes

        // You can include the id, name, email, and other basic profile info
        return redirect(config('app.frontend_url'));
    }
}
