<?php

namespace App\Http\Controllers;

use App\Models\Post;
use App\Models\PostComment;
use App\Models\Admin;
use App\Models\SegmaNotification;
use App\Events\NotificationSent;
use App\Services\AdminActivityLogger;
use App\Services\ImageService;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Log;

class PostController extends Controller
{
    public function __construct(
        private ImageService $imageService,
        private AdminActivityLogger $activityLogger
    )
    {
    }

    public function index()
    {
        $limit = 10;
        $posts = $this->postsWithLikeStatus()->with([
            // Include social/profile fields so User::profile_img_url can be computed
            'user' => fn($q) => $q->select('id', 'first_name', 'last_name', 'email', 'profile_img', 'google_id', 'facebook_id', 'is_pro', 'created_at'),
            'comments' => fn($q) => $q->latest()->limit(50),
            // Same for comment owners (so their avatar shows too)
            'comments.user' => fn($q) => $q->select('id', 'first_name', 'last_name', 'email', 'profile_img', 'google_id', 'facebook_id', 'is_pro', 'created_at')
        ])->latest()->paginate($limit);
        return response()->json($posts);
    }

    public function adminIndex(Request $request)
    {
        $filters = $request->validate([
            'search' => 'sometimes|nullable|string|max:200',
            'page' => 'sometimes|integer|min:1',
        ]);

        $posts = Post::with([
            'user:id,first_name,last_name,profile_img,google_id,facebook_id',
            'comments' => fn($query) => $query->latest(),
            'comments.user:id,first_name,last_name,profile_img,google_id,facebook_id',
        ])
            ->when($filters['search'] ?? null, function ($query, $search) {
                $query->where(function ($searchQuery) use ($search) {
                    $searchQuery
                        ->where('title', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%")
                        ->orWhereHas('user', fn($userQuery) =>
                            $userQuery->where('first_name', 'like', "%{$search}%")
                                ->orWhere('last_name', 'like', "%{$search}%")
                        );
                });
            })
            ->latest()
            ->paginate(20)
            ->withQueryString();

        return response()->json($posts);
    }

    public function userPosts()
    {
        $limit = 15;
        $posts = $this->postsWithLikeStatus()->where('user_id', Auth::id())
            ->with([
                'user' => fn($q) => $q->select('id', 'first_name', 'last_name', 'email', 'profile_img', 'google_id', 'facebook_id', 'is_pro', 'created_at'),
                'comments' => fn($q) => $q->latest()->limit(50),
                'comments.user' => fn($q) => $q->select('id', 'first_name', 'last_name', 'email', 'profile_img', 'google_id', 'facebook_id', 'is_pro', 'created_at')
            ])->latest()
            ->paginate($limit);
        return response()->json($posts);
    }

    public function getUserPosts($userId)
    {
        $limit = 15;
        $posts = $this->postsWithLikeStatus()->where('user_id', $userId)
            ->with([
                'user' => fn($q) => $q->select('id', 'first_name', 'last_name', 'email', 'profile_img', 'google_id', 'facebook_id', 'is_pro', 'created_at'),
                'comments' => fn($q) => $q->latest()->limit(50),
                'comments.user' => fn($q) => $q->select('id', 'first_name', 'last_name', 'email', 'profile_img', 'google_id', 'facebook_id', 'is_pro', 'created_at')
            ])->latest()
            ->paginate($limit);
        return response()->json($posts);
    }

    public function destroy(Request $request, $id)
    {
        $post = Post::findOrFail($id);
        $isAdmin = Admin::where('email', $request->user()->email)->exists();

        abort_unless($post->user_id === $request->user()->id || $isAdmin, 403);

        try {
            foreach (['watch_img', 'watch_img_2', 'watch_img_3'] as $field) {
                if ($post->$field) {
                    $this->imageService->deleteOldImage($post->$field);
                }
            }

            DB::transaction(function () use ($post, $request, $isAdmin) {
                $post->delete();

                if ($isAdmin) {
                    $this->activityLogger->record(
                        $request->user(),
                        'post.deleted',
                        'post',
                        (int) $post->id,
                        $post->title,
                        "Deleted community post \"{$post->title}\"."
                    );
                }
            });

            return response()->json([
                'message' => 'Post and all associated files deleted successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to delete post',
                'error' => config('app.debug') ? $e->getMessage() : 'An unexpected error occurred.'
            ], 500);
        }
    }
    public function store(Request $request)
    {
        $validated = $request->validate([
            'watch_img'   => 'required|file|image',
            'watch_img_2' => 'nullable|file|image',
            'watch_img_3' => 'nullable|file|image',
            'description' => 'required|string',
            'title'       => 'required|string|max:200',
            'brand'       => 'nullable|string|max:100',
        ]);

        $validated['watch_img'] = $this->imageService->uploadAndConvertToWebp(
            $request->file('watch_img'), 'posts/images', 900, 900, 90
        );

        if ($request->hasFile('watch_img_2')) {
            $validated['watch_img_2'] = $this->imageService->uploadAndConvertToWebp(
                $request->file('watch_img_2'), 'posts/images', 900, 900, 90
            );
        }

        if ($request->hasFile('watch_img_3')) {
            $validated['watch_img_3'] = $this->imageService->uploadAndConvertToWebp(
                $request->file('watch_img_3'), 'posts/images', 900, 900, 90
            );
        }

        $validated['user_id'] = Auth::id();
        $validated['likes'] = 0;
        $post = Post::create($validated);

        return response()->json($post, 201);
    }

    public function addComment(Request $request, Post $post)
    {
        $request->validate([
            'comment'   => 'required|string|max:1000',
            'parent_id' => 'nullable|integer|exists:post_comments,id',
        ]);

        $comment = $post->comments()->create([
            'user_id'   => Auth::id(),
            'comment'   => $request->comment,
            'parent_id' => $request->parent_id ?? null,
        ]);

        $comment->load('user');

        $authorName = Auth::user()->first_name ?? 'Someone';
        $notifications = app(NotificationService::class);
        $repliedToUserId = null;

        // Notify the parent comment author when someone replies to their comment
        if ($request->parent_id) {
            $parentComment = PostComment::find($request->parent_id);
            if ($parentComment && $parentComment->user_id !== Auth::id()) {
                $repliedToUserId = $parentComment->user_id;
                $notifications->send(
                    $parentComment->user_id,
                    'comment_reply',
                    '💬 New reply to your comment',
                    "{$authorName} replied to your comment on \"{$post->title}\".",
                    ['post_id' => $post->id, 'comment_id' => $comment->id]
                );
            }
        }

        // Notify the post owner about a new comment (not their own, and not
        // twice when the comment is a reply to the owner's own comment)
        if ($post->user_id !== Auth::id() && $post->user_id !== $repliedToUserId) {
            $notifications->send(
                $post->user_id,
                'post_comment',
                '💬 New comment on your post',
                "{$authorName} commented on \"{$post->title}\".",
                ['post_id' => $post->id, 'comment_id' => $comment->id]
            );
        }

        return response()->json($comment, 201);
    }

    public function updateComment(Request $request, Post $post, PostComment $comment)
    {
        $this->authorizeCommentMutation($request, $post, $comment);

        $validated = $request->validate([
            'comment' => 'required|string|max:1000',
        ]);

        $comment->update($validated);
        $comment->load('user');

        return response()->json($comment);
    }

    public function deleteComment(Request $request, Post $post, PostComment $comment)
    {
        $isAdmin = $this->authorizeCommentMutation($request, $post, $comment);

        DB::transaction(function () use ($request, $post, $comment, $isAdmin) {
            $comment->delete();

            if ($isAdmin) {
                $this->activityLogger->record(
                    $request->user(),
                    'comment.deleted',
                    'comment',
                    (int) $comment->id,
                    $post->title,
                    "Deleted a comment from community post \"{$post->title}\".",
                    ['post_id' => (int) $post->id]
                );
            }
        });

        return response()->noContent();
    }

    private function authorizeCommentMutation(Request $request, Post $post, PostComment $comment): bool
    {
        abort_unless((int) $comment->post_id === (int) $post->getKey(), 404);

        $user = $request->user();
        $isAdmin = Admin::where('email', $user->email)->exists();

        abort_unless($comment->user_id === $user->getKey() || $isAdmin, 403);

        return $isAdmin;
    }

    private function postsWithLikeStatus()
    {
        return Post::query()->withExists([
            'likers as is_liked_by_user' => fn($query) => $query->whereKey(Auth::id()),
        ]);
    }

    public function like(Request $request, Post $post)
    {
        $userId = $request->user()->getKey();

        $liked = DB::transaction(function () use ($post, $userId) {
            $post = Post::query()
                ->whereKey($post->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if ($post->likers()->whereKey($userId)->exists()) {
                $post->likers()->detach($userId);
                $post->decrement('likes');
                return false;
            }

            $post->likers()->attach($userId);
            $post->increment('likes');
            return true;
        });

        // Notify the post owner on a new like: once per person per post, so
        // like/unlike/like again does not flood their notifications
        if ($liked && $post->user_id !== $userId) {
            $alreadyNotified = SegmaNotification::where('user_id', $post->user_id)
                ->where('type', 'post_like')
                ->where('data->post_id', $post->getKey())
                ->where('data->liker_id', $userId)
                ->exists();

            if (!$alreadyNotified) {
                $likerName = $request->user()->first_name ?? 'Someone';
                app(NotificationService::class)->send(
                    $post->user_id,
                    'post_like',
                    '❤️ New like on your post',
                    "{$likerName} liked \"{$post->title}\".",
                    ['post_id' => $post->getKey(), 'liker_id' => $userId]
                );
            }
        }

        return response()->json([
            'liked' => $liked,
            'likes' => $post->fresh()->likes,
        ]);
    }
}

