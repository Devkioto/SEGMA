<?php

namespace App\Http\Controllers;

use App\Models\CaseMaterial;
use App\Services\ImageService;
use Illuminate\Http\Request;



class CaseMaterialController extends Controller
{
    public function __construct(private ImageService $imageService)
    {
        //
    }
    public function index(Request $request)
    {
        return CaseMaterial::all();
    }

    public function store(Request $request)
    {
        $attributes = $request->validate([
            'material' => 'required|string|max:255|unique:case_materials,material',
            'description' => 'required|string|max:5000',
            'path' => 'required|image|max:4096',
        ]);

        $file = $request->file('path');

        $attributes['path'] = $this->imageService->uploadAndConvertToWebp($file, 'case_materials/images', 1600, 700, 100);

        $caseMaterial = CaseMaterial::create($attributes);

        return response()->json($caseMaterial, 201);
    }

    public function destroy($id)
    {
        $caseMaterial = CaseMaterial::findOrFail($id);

        if ($caseMaterial->watches()->exists()) {
            return response()->json([
                'message' => 'This material is assigned to watches and cannot be deleted.',
            ], 409);
        }

        $imagePath = $caseMaterial->path;
        $caseMaterial->delete();

        if ($imagePath) {
            $this->imageService->deleteOldImage($imagePath);
        }

        return response()->noContent();
    }
}
