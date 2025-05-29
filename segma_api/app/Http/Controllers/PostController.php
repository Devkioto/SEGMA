<?php

namespace App\Http\Controllers;

use App\Models\Post;
use Illuminate\Http\Request;

class PostController extends Controller
{
    public function index()
{
    $posts = Post::with('user', 'comments.user')->latest()->get();
    return response()->json($posts); 
}

public function store(Request $request)
{
    $request->validate([
        'watch_img' => 'required|url',
        'title' => 'required|string|max:200',
    ]);

    $post = Post::create([
        'user_id' => auth()->id(),
        'watch_img' => $request->watch_img,
        'title' => $request->title,
    ]);

    return response()->json($post, 201); // 201 Created
}

}
