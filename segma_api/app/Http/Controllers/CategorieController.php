<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Watch;
use Illuminate\Http\Request;

/**
 * Categories are watch collections (De Ville, Seamaster, ...), each optionally
 * belonging to a brand.
 */
class CategorieController extends Controller
{
    public function index(Request $request) {
        return Category::with('brand:id,name')->orderBy('name')->get()
            ->map(fn (Category $category) => [
                'id' => $category->id,
                'name' => $category->name,
                'brand_id' => $category->brand_id,
                'brand' => $category->brand?->name,
            ]);
    }

    public function store(Request $request) {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:categories,name',
            'brand_id' => 'sometimes|nullable|integer|exists:brands,id',
        ]);

        $category = Category::create($validated);

        return response()->json($category->load('brand:id,name'), 201);
    }

    /**
     * Admin: change which brand a collection belongs to. Watches in the
     * collection take that brand.
     */
    public function update(Request $request, Category $category)
    {
        $validated = $request->validate([
            'brand_id' => 'present|nullable|integer|exists:brands,id',
        ]);

        $category->update(['brand_id' => $validated['brand_id']]);
        $category->load('brand:id,name');

        if ($category->brand) {
            Watch::whereHas('categories', fn ($q) => $q->whereKey($category->id))
                ->update(['brand' => $category->brand->name]);
        }

        return response()->json([
            'id' => $category->id,
            'name' => $category->name,
            'brand_id' => $category->brand_id,
            'brand' => $category->brand?->name,
        ]);
    }

    public function destroy($id)
    {
        $category = Category::findOrFail($id);

        if ($category->watches()->exists()) {
            return response()->json([
                'message' => 'This category is assigned to watches and cannot be deleted.',
            ], 409);
        }

        $category->delete();

        return response()->noContent();
    }
}
