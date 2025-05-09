<?php

namespace App\Http\Controllers;

use App\Http\Resources\WatchResource;
use App\Models\Category;
use App\Models\Watch;
use Illuminate\Http\Request;

class WatchController extends Controller
{

    public function index(Request $request)
    {
        //for farther we will use actions inside index method<!>
        if ($request->has('type')) {
            switch ($request->input('type')) {
                case 'exclusive':
                    # code...
                    return WatchResource::collection(
                        Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'technical_data'])
                            ->whereHas('categories', fn($query) => $query->where('name', 'Exclusive'))
                            ->get()
                    );
                    break;
                case 'new':
                    # code...
                    return WatchResource::collection(
                        Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'technical_data'])
                            ->where('release_date', '>=', now()->subYear())
                            ->get()
                    );
                    break;
                default:
                    # code...
                    return response()->json([
                        'message' => 'Invalid type provided'
                    ], 400);
                    break;
            }
        }
        return WatchResource::collection(
            Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'technical_data'])->get()
        );
    }

    public function show($id)
    {
        // Fetch a single watch by ID with its related data
        $watch = Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'auctions', 'technical_data'])->findOrFail($id);

        return response()->json($watch);
    }
}
