<?php

namespace App\Http\Middleware;

use App\Models\Admin;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user || !Admin::where('email', $user->email)->exists()) {
            return response()->json([
                'error' => 'Forbidden',
                'message' => 'Only admins may manage auctions.',
            ], 403);
        }

        return $next($request);
    }
}
