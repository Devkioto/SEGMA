<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->api(prepend: [
            \Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful::class,
        ]);

        $middleware->alias([
            'verified' => \App\Http\Middleware\EnsureEmailIsVerified::class,
            'guest_or_google' => \App\Http\Middleware\AllowGoogleUserWithoutPassword::class,
        ]);

        $middleware->redirectGuestsTo((function (Request $request) {
            // Redirect authenticated users to the React frontend
            return env('FRONTEND_URL', 'http://localhost:5173').'/myprofile';
        }));

        $middleware->redirectUsersTo((function (Request $request) {
            // Redirect authenticated users to the React frontend
            return env('FRONTEND_URL', 'http://localhost:5173');
        }));

        //
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();
