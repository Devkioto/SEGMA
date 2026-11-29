<?php

namespace App\Http\Controllers;

use App\Http\Resources\WatchResource;
use App\Models\Watch;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;

use function PHPSTORM_META\map;

class CartController extends Controller
{

    // rest qte problem
    public function verify(Request $request)
    {
        $validated = $request->validate([
            'items' => 'required|array',
            'items.*.id' => 'required|integer|exists:watches,id',
            'items.*.quantity' => 'nullable|integer|min:1',
        ]);

        $inputItems = collect($validated['items'])->keyBy('id');
        $ids = $inputItems->keys();

        $dbWatches = Watch::with(['categories', 'case_materials', 'watch_images', 'technical_data'])
            ->whereIn('id', $ids)
            ->where('status', 'published') // drafts cannot be bought
            ->get()
            ->keyBy('id');

        $verifiedItems = $dbWatches->map(function ($watch, $id) use ($inputItems) {
            $quantity = (int) ($inputItems[$id]['quantity'] ?? 1);
            $watch->quantity = $quantity > $watch->stock ? $watch->stock : $quantity;

            return 
               new WatchResource($watch)
            ;
        })->values();

        return response()->json([
            'verified_items' => $verifiedItems
        ]);
    }
}
