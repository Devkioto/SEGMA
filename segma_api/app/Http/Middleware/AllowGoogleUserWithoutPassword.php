<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class AllowGoogleUserWithoutPassword
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (Auth::check()) {
            $user = Auth::user();

            // Allow Google-authenticated users with no password set
            if ($user->google_id && $user->password === null) {
                return $next($request);
            }

            // Redirect other authenticated users
            return redirect()->to(env('FRONTEND_URL') . 'http://localhost:5173');
        }

        // Allow guests
        return $next($request);
    }
}
