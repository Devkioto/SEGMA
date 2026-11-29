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
            'items.*.strap_id' => 'nullable|integer',
        ]);

        $inputItems = collect($validated['items'])->keyBy('id');
        $ids = $inputItems->keys();

        $dbWatches = Watch::with(['categories', 'case_materials', 'watch_images', 'technical_data', 'straps'])
            ->whereIn('id', $ids)
            ->where('status', 'published') // drafts cannot be bought
            ->get()
            ->keyBy('id');

        $verifiedItems = $dbWatches->map(function ($watch, $id) use ($inputItems) {
            $quantity = (int) ($inputItems[$id]['quantity'] ?? 1);
            $watch->quantity = $quantity > $watch->stock ? $watch->stock : $quantity;

            // Chosen strap: must be one of this watch's straps; otherwise fall back to its default
            $straps = $watch->straps;
            $chosen = $straps->firstWhere('id', (int) ($inputItems[$id]['strap_id'] ?? 0))
                ?? $straps->firstWhere('pivot.is_default', true)
                ?? $straps->first();
            $watch->selected_strap = $chosen ? [
                'id' => $chosen->id,
                'name' => $chosen->name,
                'description' => $chosen->description,
                'color_name' => $chosen->color_name,
                'image' => $chosen->image_url,
            ] : null;

            return 
               new WatchResource($watch)
            ;
        })->values();

        return response()->json([
            'verified_items' => $verifiedItems
        ]);
    }
}
