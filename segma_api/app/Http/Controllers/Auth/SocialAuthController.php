<?php

namespace App\Http\Controllers\Auth;

use Laravel\Socialite\Facades\Socialite;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use App\Http\Controllers\Controller;
use App\Mail\WelcomeMail;
use Illuminate\Http\Request;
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
            Password::sendResetLink(['email' => $user->email]);
            cookie()->queue(cookie('reset_email_sent', true, 5)); // expires in 5 minutes
        }
        if ($user->wasRecentlyCreated) {
            // Send welcome mail
            Mail::to($user->email)->send(new WelcomeMail($user));
        }

        $user = Auth::user();

        // You can include the id, name, email, and other basic profile info
        return response()->json([
            'user' => [
                'id' => $user->id,
                'first_name' => $user->first_name,
                'email' => $user->email,
                'profile_img' => $user->profile_img,
            ],
            'message' => 'Successfully logged in',
        ]);
    }
}
