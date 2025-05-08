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
        'api/*',  // Exclude all API routes
        'ask',    // Or specifically exclude your ask route
    ];

    public function handle(Request $request, Closure $next): Response
    {
        return $next($request);
    }
}