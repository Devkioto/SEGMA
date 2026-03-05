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
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class WatchController extends Controller
{
    public function __construct(private ImageService $imageService)
    {
        //
    }
    public function index(Request $request)
    {
        // Pagination limit
        $limit = min((int)$request->input('limit', 12), 100); // Max 100 per page
        $page = max(1, (int)$request->input('page', 1));

        if ($request->has('type')) {
            $number = $request->input('number');

            switch ($request->input('type')) {
                case 'exclusive':
                    $query = Watch::with([
                        'categories' => fn($q) => $q->select('categories.id', 'categories.name'),
                        'case_materials' => fn($q) => $q->select('case_materials.id', 'case_materials.material'),
                        'watch_images' => fn($q) => $q->select('id', 'watch_id', 'image_path')->limit(3),
                        'technical_data' => fn($q) => $q->select('id', 'watch_id', 'features', 'dial_color')
                    ])->whereHas('categories', fn($q) => $q->where('name', 'Exclusive'));
                    break;

                case 'new':
                    $query = Watch::with([
                        'categories' => fn($q) => $q->select('categories.id', 'categories.name'),
                        'case_materials' => fn($q) => $q->select('case_materials.id', 'case_materials.material'),
                        'watch_images' => fn($q) => $q->select('id', 'watch_id', 'image_path')->limit(3),
                        'technical_data' => fn($q) => $q->select('id', 'watch_id', 'features', 'dial_color')
                    ])->where('release_date', '>=', now()->subYear());
                    break;

                default:
                    return response()->json(['message' => 'Invalid type provided'], 400);
            }

            // Apply limit if specified
            if ($number !== null && strtolower($number) !== 'all') {
                $query->limit((int)$number);
            } else {
                $query->paginate($limit);
            }

            return WatchResource::collection($query->get());
        }

        // Default: paginated list
        $watches = Watch::with([
            'categories' => fn($q) => $q->select('categories.id', 'categories.name'),
            'case_materials' => fn($q) => $q->select('case_materials.id', 'case_materials.material'),
            'watch_images' => fn($q) => $q->select('id', 'watch_id', 'image_path')->limit(3),
            'technical_data' => fn($q) => $q->select('id', 'watch_id', 'features', 'dial_color')
        ])->paginate($limit);

        return WatchResource::collection($watches);
    }



    public function show($id)
    {
        $watch = Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'auctions', 'technical_data'])->findOrFail($id);
        return response()->json(new WatchResource($watch));
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'title' => 'sometimes|string|max:200',
            'subTitle' => 'sometimes|string|max:200',
            'price' => 'sometimes|numeric',
            'review' => 'sometimes|numeric|min:0|max:5',
            'color' => 'sometimes|string',
            'made_in' => 'sometimes|string|max:100',
            'warranty' => 'sometimes|string|max:100',
            'stock' => 'sometimes|integer',
            'Size' => 'sometimes|string|max:45',
            'release_date' => 'sometimes|date',
            'description' => 'sometimes|string',
            'serial_number' => 'sometimes|string|max:255',
            'gender' => 'sometimes|string',
            'main_img' => 'sometimes|file|image',
            'dial_color' => 'sometimes|string',
            'catalogue' => 'sometimes|string',
            'moreImgs.*' => 'nullable|file|image',
            'video' => 'nullable|file|video',
            'technicalData' => 'sometimes|array',
            'case_materials' => 'sometimes|array',
            'features' => 'sometimes|array',
        ]);

        $watch = Watch::with(['technical_data', 'categories', 'case_materials', 'watch_images', 'watch_videos'])
            ->find($id);

        // Handle main image update
        if ($request->hasFile('main_img')) {
            $file = $request->file('main_img');
            $validated['main_img'] = $this->imageService->uploadAndConvertToWebp($file, 'watch/images', 700, 700, 100);

            // Delete old image if exists
            if ($watch->main_img) {
                $this->imageService->deleteOldImage($watch->main_img);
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
            $watch->watch_images()->delete();

            foreach ($request->file('moreImgs') as $image) {
                $path = $this->imageService->uploadAndConvertToWebp($image, 'watch/images', 700, 1000, 100);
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
            'categories',
            'case_materials',
            'watch_images',
            'watch_videos',
            'technical_data'
        ])));
    }
    //! delete
    public function destroy($id)
    {
        $watch = Watch::with(['watch_images', 'watch_videos'])->findOrFail($id);

        try {
            // Delete main image
            if ($watch->main_img) {
                $this->imageService->deleteOldImage($watch->main_img); // ✅ Use ImageService
            }

            // Delete additional images
            foreach ($watch->watch_images as $image) {
                $this->imageService->deleteOldImage($image->image_path);
            }

            // Delete videos (use Storage::delete for videos) //! Attention her this may couse a problem in Future 
            foreach ($watch->watch_videos as $video) {
                Storage::delete($video->video_path); // ✅ Directly delete video files
            }

            // Delete the watch record
            $watch->delete();

            return response()->json([
                'message' => 'Watch and all associated files deleted successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to delete watch',
                'error' => $e->getMessage()
            ], 500);
        }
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
            'size' => 'required|string|max:45', // fixed capitalization
            'release_date' => 'required|date',
            'description' => 'required|string',
            'serial_number' => 'required|string|max:255',
            'gender' => 'required|string',
            'main_img' => 'required|file|image',
            'dial_color' => 'required|string',
            'catalogue' => 'required|exists:categories,id', // fixed validation
            'moreImgs.*' => 'nullable|file|image',
            'video' => 'nullable|file|mimetypes:video/mp4,video/avi,video/mpeg', // updated rule
            'technicalData' => 'required|array',
            'case_materials' => 'required|array',
            'features' => 'required|array',
        ]);

        DB::beginTransaction();

        try {
            // Upload main image
            $attributes = [];
            $file = $request->file('main_img');
            $attributes['main_img'] = $this->imageService->uploadAndConvertToWebp($file, 'watch/images', 700, 700, 100);

            // Create Watch
            $watch = Watch::create([
                'title' => $request->input('title'),
                'subTitle' => $request->input('subTitle'),
                'price' => $request->input('price'),
                'review' => $request->input('review'),
                'color' => $request->input('color'),
                'made_in' => $request->input('made_in'),
                'warranty' => $request->input('warranty'),
                'stock' => $request->input('stock'),
                'size' => $request->input('size'), // fixed key
                'release_date' => $request->input('release_date'),
                'description' => $request->input('description'),
                'serial_number' => $request->input('serial_number'),
                'dial_color' => $request->input('dial_color'),
                'gender' => $request->input('gender'),
                'main_img' => $attributes['main_img'],
            ]);

            // Handle technical data
            $technicalData = $request->input('technicalData');
            $features = implode(',', (array) $request->input('features'));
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
                'dial_color' => $request->input('dial_color'),
                'features' => $features,
            ]);

            // Attach category
            $watch->categories()->attach($request->input('catalogue'));

            // Handle additional images
            if ($request->hasFile('moreImgs')) {
                foreach ($request->file('moreImgs') as $image) {
                    $path = $this->imageService->uploadAndConvertToWebp($image, 'watch/images', 700, 1000, 100);
                    $watch->watch_images()->create(['image_path' => $path]);
                }
            }

            // Attach case materials
            foreach ($request->input('case_materials') as $material) {
                $watch->case_materials()->attach($material);
            }

            // Handle video
            if ($request->hasFile('video')) {
                $path = $request->file('video')->store('watch/videos', 'public');
                $watch->watch_videos()->create(['video_path' => $path]);
            }

            DB::commit();

            return response()->json(new WatchResource($watch->load([
                'categories',
                'case_materials',
                'watch_images',
                'watch_videos',
                'technical_data'
            ])), 201);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Watch creation failed: ' . $e->getMessage(), [
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'error' => 'Failed to create watch',
                'message' => $e->getMessage(),
                'debug' => config('app.debug') ? $e->getTraceAsString() : null
            ], 500);
        }
    }
}
