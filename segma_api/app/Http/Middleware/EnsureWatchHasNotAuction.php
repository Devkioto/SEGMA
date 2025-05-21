<?php

namespace App\Http\Middleware;

use App\Models\Auction;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureWatchHasNotAuction
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        
        if ($request->input('watch_id')) {
            $watchId = $request->input('watch_id');
            $hasAuction = Auction::where('watch_id', $watchId)->exists();

            if ($hasAuction) {
                return response()->json(['error' => 'This watch already has an auction.'], 422);
            }
           
        } # code...

        return $next($request);
    }
}
