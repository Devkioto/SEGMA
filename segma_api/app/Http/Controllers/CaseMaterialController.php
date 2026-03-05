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
            'material' => 'required|string',
            'description' => 'required|string',
            'path' => 'required|file',
        ]);

        $file = $request->file('path');

        $attributes['path'] = $this->imageService->uploadAndConvertToWebp($file, 'case_materials/images', 1600, 700, 100);

        CaseMaterial::create($attributes);

        return response()->json([
            'message' => 'case material created successfully',
            
        ], 200);
    }
}
