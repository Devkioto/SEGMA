<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;

class AuthenticatedSessionController extends Controller
{
    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): JsonResponse
    {
        $request->authenticate();

        $user = Auth::user();

        // Create Sanctum token for API requests
        $token = $user->createToken('auth_token')->plainTextToken;

        // Check if user is an admin
        $isAdmin = \App\Models\Admin::where('email', $user->email)->exists();

        // You can include the id, name, email, and other basic profile info
        return response()->json([
            'user' => [
                'id' => $user->id,
                'first_name' => $user->first_name,
                'email' => $user->email,
                'profile_img' => $user->profile_img_url,
                'is_admin' => $isAdmin,
                'is_pro' => $user->is_pro,
                'bidding_limit' => $user->bidding_limit !== null ? (float) $user->bidding_limit : null,
                'identity_status' => $user->identityStatus(),
                'identity_verified' => $user->isIdentityVerified(),
            ],
            'token' => $token,
            'message' => 'Successfully logged in',
        ]);
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): Response
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
