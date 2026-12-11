<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Watch;
use App\Models\WatchRating;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Ratings for a watch. Anyone can read them; only a customer who bought the
 * watch (a paid order that wasn't cancelled or refunded) can rate it, once,
 * and can change their rating later.
 */
class WatchRatingController extends Controller
{
    public function index(Request $request, int $watchId)
    {
        Watch::findOrFail($watchId);

        $ratings = WatchRating::with('user:id,first_name,last_name,profile_img')
            ->where('watch_id', $watchId)
            ->latest('updated_at')
            ->limit(30)
            ->get();

        $stats = WatchRating::where('watch_id', $watchId)
            ->selectRaw('COUNT(*) as count, AVG(rating) as average')
            ->first();

        $distribution = WatchRating::where('watch_id', $watchId)
            ->selectRaw('rating, COUNT(*) as total')
            ->groupBy('rating')
            ->pluck('total', 'rating');

        // Public route: the visitor is known only if they are logged in
        $user = auth('sanctum')->user();

        return response()->json([
            'average' => $stats->count ? round((float) $stats->average, 1) : null,
            'count' => (int) $stats->count,
            'distribution' => collect([5, 4, 3, 2, 1])->mapWithKeys(fn ($r) => [$r => (int) ($distribution[$r] ?? 0)]),
            'ratings' => $ratings->map(fn (WatchRating $r) => [
                'id' => $r->id,
                'rating' => $r->rating,
                'comment' => $r->comment,
                'author' => $this->displayName($r->user),
                'author_img' => $r->user?->profile_img_url,
                'date' => $r->updated_at?->toIso8601String(),
                'is_mine' => $user && $r->user_id === $user->id,
            ]),
            'can_rate' => $user ? $this->hasBought($user->id, $watchId) : false,
            'my_rating' => $user
                ? WatchRating::where('watch_id', $watchId)->where('user_id', $user->id)->first(['rating', 'comment'])
                : null,
        ]);
    }

    public function store(Request $request, int $watchId)
    {
        Watch::findOrFail($watchId);
        $user = $request->user();

        abort_unless(
            $this->hasBought($user->id, $watchId),
            403,
            'Only customers who bought this watch can rate it.'
        );

        $data = $request->validate([
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'nullable|string|max:1000',
        ]);

        $rating = WatchRating::updateOrCreate(
            ['watch_id' => $watchId, 'user_id' => $user->id],
            ['rating' => $data['rating'], 'comment' => trim($data['comment'] ?? '') ?: null]
        );

        return response()->json(['message' => 'Thank you for your rating.', 'rating' => $rating], 201);
    }

    private function hasBought(int $userId, int $watchId): bool
    {
        return DB::table('orders')
            ->join('order_items', 'order_items.order_id', '=', 'orders.id')
            ->where('orders.user_id', $userId)
            ->where('order_items.watch_id', $watchId)
            ->where('orders.status', 'paid')
            ->where(fn ($q) => $q->whereNull('orders.fulfillment_status')->orWhere('orders.fulfillment_status', '!=', 'cancelled'))
            ->exists();
    }

    /** "Hamza E." — first name and last initial only, for privacy */
    private function displayName(?User $user): string
    {
        if (!$user) {
            return 'Former customer';
        }
        $initial = $user->last_name ? ' ' . mb_strtoupper(mb_substr($user->last_name, 0, 1)) . '.' : '';

        return trim(($user->first_name ?: 'Customer') . $initial);
    }
}
