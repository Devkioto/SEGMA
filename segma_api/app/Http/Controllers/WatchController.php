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
        //for farther we will use actions inside index method<!>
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



    public function show($id)
    {
        $watch = Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'auctions', 'technical_data'])->findOrFail($id);
        return response()->json(new WatchResource($watch));
    }

    public function update(Request $request, $id)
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
            'dial_color' => 'required|string',
            'catalogue' => 'required|string',
            'moreImgs.*' => 'nullable|file|image',
            'video' => 'nullable|file|mimetypes:video/*',
            'technicalData' => 'required|array',
            'case_materials' => 'required|array',
            'features' => 'required|array',
        ]);
    
        $watch = Watch::with(['technical_data', 'categories', 'case_materials', 'watch_images', 'watch_videos'])
                    ->findOrFail($id);
    
        // Handle main image update
        if ($request->hasFile('main_img')) {
            $file = $request->file('main_img');
            $validated['main_img'] = $this->imageService->uploadAndConvertToWebp($file, 'watch/images', 300, 300, 100);
            
            // Delete old image if exists
            if ($watch->main_img) {
                $this->imageService->deleteImage($watch->main_img);
            }
        }
    
        // Update watch attributes
        $watch->update($validated);
    
        // Handle technical data update
        if ($request->has('technicalData')) {
            $technicalData = $request->input('technicalData');
            $features = $request->has('features') ? implode(',', $request->input('features')) : $watch->technical_data->features;
            
            $watch->technical_data()->updateOrCreate(
                ['watch_id' => $watch->id],
                [
                    'reference' => $technicalData['reference'] ?? $watch->technical_data->reference,
                    'case_diameter' => $technicalData['case_diameter'] ?? $watch->technical_data->case_diameter,
                    'case_thickness' => $technicalData['case_thickness'] ?? $watch->technical_data->case_thickness,
                    'water_resistance' => $technicalData['water_resistance'] ?? $watch->technical_data->water_resistance,
                    'movement' => $technicalData['movement'] ?? $watch->technical_data->movement,
                    'battery_life' => $technicalData['battery_life'] ?? $watch->technical_data->battery_life,
                    'crystal' => $technicalData['crystal'] ?? $watch->technical_data->crystal,
                    'weight' => $technicalData['weight'] ?? $watch->technical_data->weight,
                    'dial_color' => $validated['dial_color'] ?? $watch->technical_data->dial_color,
                    'features' => $features
                ]
            );
        }
    
        // Handle category update
        if ($request->has('catalogue')) {
            $watch->categories()->sync([$request->input('catalogue')]);
        }
    
        // Handle additional images
        if ($request->hasFile('moreImgs')) {
            // Delete existing images if needed
            // $watch->watch_images()->delete();
            
            foreach ($request->file('moreImgs') as $image) {
                $path = $this->imageService->uploadAndConvertToWebp($image, 'watch/images', 300, 300, 100);
                $watch->watch_images()->create(['image_path' => $path]);
            }
        }
    
        // Handle case materials update
        if ($request->has('case_materials')) {
            $watch->case_materials()->sync($request->input('case_materials'));
        }
    
        // Handle video update
        if ($request->hasFile('video')) {
            // Delete old video if exists
            if ($watch->watch_videos()->exists()) {
                Storage::delete($watch->watch_videos->first()->video_path);
                $watch->watch_videos()->delete();
            }
            
            $path = $request->file('video')->store('watch/videos', 'public');
            $watch->watch_videos()->create(['video_path' => $path]);
        }
    
        return response()->json(new WatchResource($watch->load([
            'categories', 'case_materials', 'watch_images', 'watch_videos', 'technical_data'
        ])));
    }
//! delete
    public function destroy($id)
    {
        $watch = Watch::with(['watch_images', 'watch_videos'])->findOrFail($id);
    
        // Delete main image
        if ($watch->main_img) {
            $this->deleteOldImage($watch->main_img);
        }
    
        // Delete additional images
        foreach ($watch->watch_images as $image) {
            $this->deleteOldImage($image->image_path);
        }
    
        // Delete videos
        foreach ($watch->watch_videos as $video) {
            $this->deleteOldImage($video->video_path);
        }
    
        // Delete the watch record and all related data
        $watch->delete();
    
        return response()->json([
            'message' => 'Watch and all associated files deleted successfully'
        ]);
    }
//! store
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


        'dial_color' => 'required|string',//*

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
        'dial_color' => $request->input('dial_color'),
        'gender' => $request->input('gender'),
        'main_img' => $attributes['main_img'],
    ]);

    // Handle technical data
    $technicalData = $request->input('technicalData');
    $features = implode(',', $request->input('features'));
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
        'features' => $features,
    ]);

    // Handle categories
    $category = Category::find(
        $request->input('catalogue')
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
