<?php

namespace App\Http\Controllers;

use App\Models\Category;
use Illuminate\Http\Request;

class CategorieController extends Controller
{
    public function index(Request $request) {
        return Category::all();
    }

    public function store(Request $request) {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:categories,name',
        ]);

        $category = Category::create($validated);

        return response()->json($category, 201);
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
// fonction indix provide us  id and name