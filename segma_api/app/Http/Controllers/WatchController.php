<?php

namespace App\Http\Controllers;

use App\Models\Watch;
use Illuminate\Http\Request;

class WatchController extends Controller
{
    public function index()
    {
        // Fetch all watches with their related data
        $watches = Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'auctions', 'technical_data'])->get();

        return response()->json($watches);
    }

    public function exclusive()  {
        
        
    }

    public function show($id)
    {
        // Fetch a single watch by ID with its related data
        $watch = Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'auctions', 'technical_data'])->findOrFail($id);

        return response()->json($watch);
    }
}
