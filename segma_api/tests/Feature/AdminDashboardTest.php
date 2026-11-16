<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Order;
use App\Models\Post;
use App\Models\PostComment;
use App\Models\User;
use App\Models\Watch;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_non_admin_cannot_access_admin_dashboard_data(): void
    {
        $this->actingAs(User::factory()->create())
            ->getJson('/api/admin/dashboard')
            ->assertForbidden();
    }

    public function test_admin_dashboard_reports_real_store_counts(): void
    {
        $user = $this->createAdminUser();
        Watch::factory()->create(['stock' => 2]);

        $this->actingAs($user)
            ->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('total_watches', 1)
            ->assertJsonPath('total_users', 1)
            ->assertJsonPath('low_stock_watches.0.stock', 2);
    }

    public function test_admin_can_update_fulfillment_without_changing_order_payment_status(): void
    {
        $user = $this->createAdminUser();
        $customer = User::factory()->create();
        $watch = Watch::factory()->create();
        $order = Order::create([
            'user_id' => $customer->id,
            'status' => 'paid',
            'shipping_address' => 'Test address',
        ]);
        $order->watches()->attach($watch->id, [
            'quantity' => 1,
            'price' => $watch->price,
        ]);

        $this->actingAs($user)
            ->patchJson("/api/admin/orders/{$order->id}/fulfillment", [
                'fulfillment_status' => 'shipped',
            ])
            ->assertOk()
            ->assertJsonPath('order.fulfillment_status', 'shipped');

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'status' => 'paid',
            'fulfillment_status' => 'shipped',
        ]);
    }

    public function test_non_admin_cannot_manage_catalogue_options_or_moderate_posts(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/admin/categories', ['name' => 'Luxury'])
            ->assertForbidden();

        $this->actingAs($user)
            ->getJson('/api/admin/posts')
            ->assertForbidden();
    }

    public function test_admin_can_moderate_posts_and_comments(): void
    {
        $admin = $this->createAdminUser();
        $author = User::factory()->create();
        $post = Post::create([
            'user_id' => $author->id,
            'watch_img' => '',
            'title' => 'Community post',
            'description' => 'Post description',
        ]);
        $comment = PostComment::create([
            'user_id' => $author->id,
            'post_id' => $post->id,
            'comment' => 'Community comment',
        ]);

        $this->actingAs($admin)
            ->getJson('/api/admin/posts')
            ->assertOk()
            ->assertJsonPath('data.0.comments.0.comment', 'Community comment');

        $this->actingAs($admin)
            ->deleteJson("/api/admin/posts/{$post->id}/comments/{$comment->id}")
            ->assertNoContent();

        $this->actingAs($admin)
            ->deleteJson("/api/admin/posts/{$post->id}")
            ->assertOk();
    }

    private function createAdminUser(): User
    {
        $user = User::factory()->create();

        Admin::create([
            'name' => $user->first_name,
            'email' => $user->email,
            'password' => Hash::make('test-password'),
            'role' => 'admin',
        ]);

        return $user;
    }
}
