<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Watch;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class WatchRatingTest extends TestCase
{
    use RefreshDatabase;

    private function order(User $user, Watch $watch, string $status = 'paid', ?string $fulfillment = 'unfulfilled'): void
    {
        $orderId = DB::table('orders')->insertGetId([
            'user_id' => $user->id,
            'status' => $status,
            'fulfillment_status' => $fulfillment,
            'shipping_address' => '1 Test Street',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('order_items')->insert([
            'order_id' => $orderId,
            'watch_id' => $watch->id,
            'price' => 100,
            'quantity' => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_anyone_can_read_ratings(): void
    {
        $watch = Watch::factory()->create();

        $this->getJson("/api/watches/{$watch->id}/ratings")
            ->assertOk()
            ->assertJson(['count' => 0, 'average' => null, 'can_rate' => false]);
    }

    public function test_a_buyer_can_rate_and_update_their_rating(): void
    {
        $watch = Watch::factory()->create();
        $buyer = User::factory()->create(['first_name' => 'Hamza', 'last_name' => 'Elh']);
        $this->order($buyer, $watch);

        $this->actingAs($buyer)->postJson("/api/watches/{$watch->id}/ratings", ['rating' => 4, 'comment' => 'Lovely'])
            ->assertCreated();
        $this->actingAs($buyer)->postJson("/api/watches/{$watch->id}/ratings", ['rating' => 5])
            ->assertCreated();

        $this->assertDatabaseCount('watch_ratings', 1);
        $this->actingAs($buyer)->getJson("/api/watches/{$watch->id}/ratings")
            ->assertOk()
            ->assertJson(['count' => 1, 'average' => 5, 'can_rate' => true])
            ->assertJsonPath('ratings.0.author', 'Hamza E.');
    }

    public function test_someone_who_did_not_buy_cannot_rate(): void
    {
        $watch = Watch::factory()->create();
        $stranger = User::factory()->create();

        $this->actingAs($stranger)->postJson("/api/watches/{$watch->id}/ratings", ['rating' => 5])
            ->assertForbidden();
        $this->assertDatabaseCount('watch_ratings', 0);
    }

    public function test_unpaid_refunded_or_cancelled_orders_do_not_count(): void
    {
        $watch = Watch::factory()->create();
        foreach ([['pending_payment', 'unfulfilled'], ['refunded', 'cancelled'], ['paid', 'cancelled']] as [$status, $fulfillment]) {
            $user = User::factory()->create();
            $this->order($user, $watch, $status, $fulfillment);

            $this->actingAs($user)->postJson("/api/watches/{$watch->id}/ratings", ['rating' => 5])
                ->assertForbidden();
        }
    }

    public function test_guests_cannot_rate_and_rating_must_be_1_to_5(): void
    {
        $watch = Watch::factory()->create();
        $this->postJson("/api/watches/{$watch->id}/ratings", ['rating' => 5])->assertUnauthorized();

        $buyer = User::factory()->create();
        $this->order($buyer, $watch);
        $this->actingAs($buyer)->postJson("/api/watches/{$watch->id}/ratings", ['rating' => 6])
            ->assertUnprocessable();
    }
}
