<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use App\Models\Watch;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class BrandController extends Controller
{
    /** Public: brands with their collections, e.g. Omega → [De Ville, Seamaster, ...]. */
    public function index()
    {
        return Brand::with(['collections:id,name,brand_id'])
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (Brand $brand) => [
                'id' => $brand->id,
                'name' => $brand->name,
                'collections' => $brand->collections->map(fn ($c) => ['id' => $c->id, 'name' => $c->name])->values(),
            ]);
    }

    /** Admin: create a brand. */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('brands', 'name')],
        ]);

        $brand = Brand::create(['name' => trim($validated['name'])]);

        return response()->json(['id' => $brand->id, 'name' => $brand->name, 'collections' => []], 201);
    }

    /** Admin: delete a brand that no watch uses. Its collections are kept (unlinked). */
    public function destroy(Brand $brand)
    {
        $collectionIds = $brand->collections()->pluck('id');
        $inUse = Watch::where('brand', $brand->name)->exists()
            || Watch::whereHas('categories', fn ($q) => $q->whereIn('categories.id', $collectionIds))->exists();

        if ($inUse) {
            return response()->json([
                'message' => 'This brand is used by watches and cannot be deleted.',
            ], 409);
        }

        $brand->delete(); // categories.brand_id is set to NULL by the foreign key

        return response()->noContent();
    }
}
