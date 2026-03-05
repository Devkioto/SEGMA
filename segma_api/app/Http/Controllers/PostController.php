<?php

namespace App\Http\Controllers;

use App\Models\Post;
use App\Services\ImageService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Log;

class PostController extends Controller
{
    public function __construct(private ImageService $imageService)
    {
    }

    public function index()
    {
        $limit = 10;
        $posts = Post::with([
            // Include social/profile fields so User::profile_img_url can be computed
            'user' => fn($q) => $q->select('id', 'first_name', 'last_name', 'email', 'profile_img', 'google_id', 'facebook_id', 'is_pro', 'created_at'),
            'comments' => fn($q) => $q->latest()->limit(5),
            // Same for comment owners (so their avatar shows too)
            'comments.user' => fn($q) => $q->select('id', 'first_name', 'last_name', 'email', 'profile_img', 'google_id', 'facebook_id', 'is_pro', 'created_at')
        ])->latest()->paginate($limit);
        return response()->json($posts);
    }

    public function userPosts()
    {
        $limit = 15;
        $posts = Post::where('user_id', Auth::id())
            ->with([
                'user' => fn($q) => $q->select('id', 'first_name', 'last_name', 'email', 'profile_img', 'google_id', 'facebook_id', 'is_pro', 'created_at'),
                'comments' => fn($q) => $q->latest()->limit(5),
                'comments.user' => fn($q) => $q->select('id', 'first_name', 'last_name', 'email', 'profile_img', 'google_id', 'facebook_id', 'is_pro', 'created_at')
            ])->latest()
            ->paginate($limit);
        return response()->json($posts);
    }

    public function getUserPosts($userId)
    {
        $limit = 15;
        $posts = Post::where('user_id', $userId)
            ->with([
                'user' => fn($q) => $q->select('id', 'first_name', 'last_name', 'email', 'profile_img', 'google_id', 'facebook_id', 'is_pro', 'created_at'),
                'comments' => fn($q) => $q->latest()->limit(5),
                'comments.user' => fn($q) => $q->select('id', 'first_name', 'last_name', 'email', 'profile_img', 'google_id', 'facebook_id', 'is_pro', 'created_at')
            ])->latest()
            ->paginate($limit);
        return response()->json($posts);
    }

    public function destroy($id)
    {
        $post = Post::findOrFail($id);

        try {
            // Delete main image
            if ($post->watch_img) {
                $this->imageService->deleteOldImage($post->watch_img);
            }



            // Delete the post record
            $post->delete();

            return response()->json([
                'message' => 'Post and all associated files deleted successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to delete post',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    public function store(Request $request)
    {

       $validated = $request->validate([
            'watch_img' => 'required|file|image',
            'description' => 'required|string',
            'title' => 'required|string|max:200',

        ]);
        $file = $request->file('watch_img');

        $validated['watch_img'] = $this->imageService->uploadAndConvertToWebp($file, 'posts/images', 700, 700, 100);
        $validated['user_id'] = Auth::id();
        $validated['likes'] = 0;
        $post = Post::create($validated);

        return response()->json($post, 201);
    }

    public function addComment(Request $request, Post $post)
    {
        $request->validate([
            'comment' => 'required|string|max:1000',
        ]);

        $comment = $post->comments()->create([
            'user_id' => Auth::id(),
            'comment' => $request->comment,
        ]);

        // Load the user relationship for the response
        $comment->load('user');

        return response()->json($comment, 201);
    }

    /**
     * Like a post (increments likes count).
     */
    public function like(Post $post)
    {
        $post->increment('likes');
        return response()->json(['likes' => $post->fresh()->likes]);
    }
}

