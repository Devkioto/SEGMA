<?php

namespace Tests\Feature;

use App\Models\Post;
use App\Models\PostComment;
use App\Models\Admin;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class PostTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_posts_endpoint_returns_success(): void
    {
        $response = $this->getJson('/api/posts');

        $response->assertStatus(200);
    }

    public function test_authenticated_user_can_toggle_a_post_like(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $post = Post::create([
            'user_id' => $user->id,
            'watch_img' => 'posts/test.webp',
            'title' => 'Test post',
            'description' => 'Post description',
            'likes' => 0,
        ]);

        $this->actingAs($user)
            ->postJson("/api/posts/{$post->id}/like")
            ->assertOk()
            ->assertJson(['liked' => true, 'likes' => 1]);

        $this->getJson('/api/posts')
            ->assertOk()
            ->assertJsonPath('data.0.is_liked_by_user', true);

        $this->postJson("/api/posts/{$post->id}/like")
            ->assertOk()
            ->assertJson(['liked' => false, 'likes' => 0]);

        $this->actingAs($otherUser)
            ->postJson("/api/posts/{$post->id}/like")
            ->assertOk()
            ->assertJson(['liked' => true, 'likes' => 1]);

        $this->assertDatabaseCount('post_likes', 1);
    }

    public function test_like_requires_authentication(): void
    {
        $user = User::factory()->create();
        $post = Post::create([
            'user_id' => $user->id,
            'watch_img' => 'posts/test.webp',
            'title' => 'Test post',
            'description' => 'Post description',
            'likes' => 0,
        ]);

        $this->postJson("/api/posts/{$post->id}/like")->assertUnauthorized();
        $this->assertDatabaseCount('post_likes', 0);
    }

    public function test_comment_author_can_edit_and_delete_their_comment(): void
    {
        $author = User::factory()->create();
        $post = $this->createPost($author);
        $comment = $this->createComment($post, $author);

        $this->actingAs($author)
            ->putJson("/api/posts/{$post->id}/comments/{$comment->id}", [
                'comment' => 'Updated comment',
            ])
            ->assertOk()
            ->assertJsonPath('comment', 'Updated comment');

        $this->deleteJson("/api/posts/{$post->id}/comments/{$comment->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('post_comments', ['id' => $comment->id]);
    }

    public function test_only_comment_author_or_admin_can_edit_or_delete_a_comment(): void
    {
        $author = User::factory()->create();
        $otherUser = User::factory()->create();
        $post = $this->createPost($author);
        $comment = $this->createComment($post, $author);

        $this->actingAs($otherUser)
            ->putJson("/api/posts/{$post->id}/comments/{$comment->id}", [
                'comment' => 'Unauthorized update',
            ])
            ->assertForbidden();

        $this->deleteJson("/api/posts/{$post->id}/comments/{$comment->id}")
            ->assertForbidden();

        Admin::create([
            'name' => 'Admin User',
            'email' => $otherUser->email,
            'password' => Hash::make(Str::random(64)),
            'role' => 'admin',
        ]);

        $this->actingAs($otherUser)
            ->putJson("/api/posts/{$post->id}/comments/{$comment->id}", [
                'comment' => 'Admin update',
            ])
            ->assertOk()
            ->assertJsonPath('comment', 'Admin update');
    }

    public function test_comment_edit_and_delete_require_authentication(): void
    {
        $author = User::factory()->create();
        $post = $this->createPost($author);
        $comment = $this->createComment($post, $author);

        $this->putJson("/api/posts/{$post->id}/comments/{$comment->id}", [
            'comment' => 'Unauthenticated update',
        ])->assertUnauthorized();

        $this->deleteJson("/api/posts/{$post->id}/comments/{$comment->id}")
            ->assertUnauthorized();
    }

    private function createPost(User $user): Post
    {
        return Post::create([
            'user_id' => $user->id,
            'watch_img' => 'posts/test.webp',
            'title' => 'Test post',
            'description' => 'Post description',
            'likes' => 0,
        ]);
    }

    private function createComment(Post $post, User $user): PostComment
    {
        return PostComment::create([
            'post_id' => $post->id,
            'user_id' => $user->id,
            'comment' => 'Original comment',
        ]);
    }
}
