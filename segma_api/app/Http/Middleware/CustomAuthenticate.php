<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Contracts\Auth\Factory as Auth;
use Illuminate\Http\Request;

class CustomAuthenticate
{
    protected $auth;

    public function __construct(Auth $auth)
    {
        $this->auth = $auth;
    }

    public function handle(Request $request, Closure $next, ...$guards)
    {
        // If the user is not authenticated, return a 401 Unauthorized
        if (!$this->auth->guard()->check()) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => 'Authentication required.',
                ], 401); // User is not logged in, send 401
            }

            // Fallback for non-JSON requests (redirect to login)
            return redirect()->to(env('FRONTEND_URL','localhost:5173').'/myprofile');
        }

        return $next($request);
    }
}
