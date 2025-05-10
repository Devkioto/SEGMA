<?php

namespace App\Http\Controllers;

use App\Models\Watch;
use Illuminate\Http\Request;
use App\Services\ImageService;
class WatchController extends Controller
{
    public function __construct(private ImageService $imageService)
    {
        //
    }
    public function index()
    {
        $watches = Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'auctions', 'technical_data'])->get();
        return response()->json($watches);
    }

    public function show($id)
    {
        $watch = Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'auctions', 'technical_data'])->findOrFail($id);
        return response()->json($watch);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string',
            'subTitle' => 'nullable|string',
            'brand' => 'required|string',
            'price' => 'required|numeric',
            'review' => 'nullable|string',
            'color' => 'nullable|string',
            'made_in' => 'nullable|string',
            'warranty' => 'nullable|string',
            'stock' => 'required|integer',
            'release_date' => 'nullable|date',
            'description' => 'nullable|string',
            'main_img' => 'nullable|string',
            'serial_number' => 'nullable|string',
            'bracelet_material' => 'nullable|string',
            'bracelet_clasp_type' => 'nullable|string',
        ]);

        $watch = Watch::create($validated);

        return response()->json(['message' => 'Watch created successfully', 'watch' => $watch], 201);
    }

    public function update(Request $request, $id)
    {
        $watch = Watch::findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|required|string',
            'subTitle' => 'nullable|string',
            'brand' => 'sometimes|required|string',
            'price' => 'sometimes|required|numeric',
            'review' => 'nullable|string',
            'color' => 'nullable|string',
            'made_in' => 'nullable|string',
            'warranty' => 'nullable|string',
            'stock' => 'sometimes|required|integer',
            'release_date' => 'nullable|date',
            'description' => 'nullable|string',
            'main_img' => 'nullable|string',
            'serial_number' => 'nullable|string',
            'bracelet_material' => 'nullable|string',
            'bracelet_clasp_type' => 'nullable|string',
        ]);

        $watch->update($validated);

        return response()->json(['message' => 'Watch updated successfully', 'watch' => $watch]);
    }

    public function destroy($id)
    {
        $watch = Watch::findOrFail($id);
        $watch->delete();

        return response()->json(['message' => 'Watch deleted successfully']);
    }

    // Placeholder for exclusive watches (example: premium watches or by criteria)
    public function exclusive()
    {
        $exclusiveWatches = Watch::where('price', '>', 10000)->with(['categories'])->get(); // Example condition
        return response()->json($exclusiveWatches);
    }
}
