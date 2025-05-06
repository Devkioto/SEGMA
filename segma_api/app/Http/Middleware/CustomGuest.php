<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;

class CustomGuest
{
    public function handle(Request $request, Closure $next)
    {
        // If the user is authenticated, send a 403 error for guest requests
        if ($request->user()) {
            // If the request expects JSON
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => 'Already authenticated.',
                ], 403); // Or 401 if you prefer Unauthorized
            }

            // Redirect to a default page for guests
            return redirect()->to(env('FRONTEND_URL','localhost:5173')); // Or any route you want for authenticated users
        }

        return $next($request);
    }
}
