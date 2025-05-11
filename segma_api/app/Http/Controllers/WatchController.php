<?php

namespace App\Http\Controllers;

use App\Http\Resources\WatchResource;
use App\Models\CaseMaterial;
use App\Models\Category;
use App\Models\Technical_data;
use App\Models\Watch;
use App\Services\ImageService;
use ArrayObject;
use Illuminate\Http\Request;

class WatchController extends Controller
{
    public function __construct(private ImageService $imageService)
    {
        //
    }
    public function index(Request $request)
    {
        if ($request->has('type')) {
            switch ($request->input('type')) {
                case 'exclusive':
                    return WatchResource::collection(
                        Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'technical_data'])
                            ->whereHas('categories', fn($query) => $query->where('name', 'Exclusive'))
                            ->get()
                    );
                case 'new':
                    return WatchResource::collection(
                        Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'technical_data'])
                            ->where('release_date', '>=', now()->subYear())
                            ->get()
                    );
                default:
                    return response()->json([
                        'message' => 'Invalid type provided'
                    ], 400);
            }
        }

        return WatchResource::collection(
            Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'technical_data'])->get()
        );
    }

    public function exclusive()
    {
        return WatchResource::collection(
            Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'technical_data'])
                ->whereHas('categories', fn($query) => $query->where('name', 'Exclusive'))
                ->get()
        );
    }

    public function show($id)
    {
        $watch = Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'auctions', 'technical_data'])->findOrFail($id);
        return response()->json(new WatchResource($watch));
    }

    public function store(Request $request)
{
    $validated = $request->validate([
        'title' => 'required|string|max:200',
        'subTitle' => 'required|string|max:200',
        'price' => 'required|numeric',
        'review' => 'required|numeric|min:0|max:5',
        'color' => 'required|string',
        'made_in' => 'required|string|max:100',
        'warranty' => 'required|string|max:100',
        'stock' => 'required|integer',
        'Size' => 'required|string|max:45',
        'release_date' => 'required|date',
        'description' => 'required|string',
        'serial_number' => 'required|string|max:255',
        'gender' => 'required|string',
        'main_img' => 'required|file|image',


        'DialColor' => 'required|string',//*

        'catalogue' => 'required|string',//*



        'moreImgs.*' => 'nullable|file|image',//*
        
        'video' => 'nullable|file|video',//*
        
        'technicalData' => 'required|array',//*
        'case_materials'=> 'required|array',//*

        'features' => 'required|array',//*
    ]);

    // Handle file uploads
    $file = $request->file('main_img');
    $attributes['main_img'] = $this->imageService->uploadAndConvertToWebp($file, 'watch/images', 300, 300, 100);

    $watch = Watch::create([
        'title' => $request->input('title'),
        'subTitle' => $request->input('subTitle'),
        'price' => $request->input('price'),
        'review' => $request->input('review'),
        'color' => $request->input('color'),
        'made_in' => $request->input('made_in'),
        'warranty' => $request->input('warranty'),
        'stock' => $request->input('stock'),
        'Size' => $request->input('Size'),
        'release_date' => $request->input('release_date'),
        'description' => $request->input('description'),
        'serial_number' => $request->input('serial_number'),
        'DialColor' => $request->input('DialColor'),
        'gender' => $request->input('gender'),
        'main_img' => $attributes['main_img'],
    ]);

    // Handle technical data
    $technicalData = $request->input('technicalData');
    Technical_data::create([
        'watch_id' => $watch->id,
        'reference' => $technicalData['reference'],
        'case_diameter' => $technicalData['case_diameter'],
        'case_thickness' => $technicalData['case_thickness'],
        'water_resistance' => $technicalData['water_resistance'],
        'movement' => $technicalData['movement'],
        'battery_life' => $technicalData['battery_life'],
        'crystal' => $technicalData['crystal'],
        'weight' => $technicalData['weight'],
        'dial_color' =>$request->input('dial_color'),
        'features' =>$request->input('features'),
    ]);

    // Handle categories
    $category = Category::find(
        $request->input('categories')
    );
    $watch->categories()->attach($category->id);

    // Handle additional images
    if ($request->hasFile('moreImgs')) {
        foreach ($request->file('moreImgs') as $image) {
            $path = $this->imageService->uploadAndConvertToWebp($image, 'watch/images', 300, 300, 100);
            $watch->watch_images()->create(['image_path' => $path]);
        }
    }



    //? Handle case materials
    foreach ($request->input('case_materials') as $material) {
        $watch->case_materials()->attach($material);
    }



    //? Handle video
    if ($request->hasFile('video')) {
        $path = $request->file('video')->store('watch/videos', 'public');
        $watch->watch_videos()->create(['video_path' => $path]);
    }

    return response()->json(new WatchResource($watch->load([
        'categories', 'case_materials', 'watch_images', 'watch_videos', 'technical_data'
    ])), 201);
}


}
