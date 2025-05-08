<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyCsrfToken
{
    /**
     * The URIs that should be excluded from CSRF verification.
     * @var array<int, string>
     */
    protected $except = [
        'ask',                // Exact route
        'api/*',              // All API routes
        'api/ask',            // If your route is prefixed with api/
    ];

    public function handle(Request $request, Closure $next): Response
    {
        return $next($request);
    }
}