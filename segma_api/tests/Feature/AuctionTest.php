<?php

namespace Tests\Feature;

use App\Http\Resources\AuctionResource;
use App\Events\AuctionEnded;
use App\Models\Admin;
use App\Models\Auction;
use App\Models\User;
use App\Models\Watch;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuctionTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_auctions_endpoint_returns_success(): void
    {
        $response = $this->getJson('/api/auctions');

        $response->assertStatus(200);
    }

    public function test_public_top_auctions_endpoint_returns_success(): void
    {
        $response = $this->getJson('/api/auctions/top');

        $response->assertStatus(200);
    }

    public function test_public_auction_resource_does_not_expose_a_stream_key_field(): void
    {
        $auction = new Auction(['stream_key' => 'private-publish-key']);
        $auctionData = (new AuctionResource($auction))->resolve();

        $this->assertArrayNotHasKey('stream_key', $auctionData);
    }

    public function test_auction_resource_builds_the_media_mtx_hls_url_from_its_stream_key(): void
    {
        config(['streaming.hls_base_url' => 'http://127.0.0.1:8080/live']);
        $auction = new Auction([
            'stream_key' => 'auction-key',
            'stream_url' => 'http://localhost:8080/hls/auction-key.m3u8',
        ]);

        $auctionData = (new AuctionResource($auction))->resolve();

        $this->assertSame(
            'http://127.0.0.1:8080/live/auction-key/index.m3u8',
            $auctionData['stream_url']
        );
    }

    public function test_non_admin_cannot_create_an_auction(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/auctions')
            ->assertForbidden();
    }

    public function test_admin_can_create_an_auction_with_a_starting_bid_and_increment(): void
    {
        $user = $this->createAdminUser();
        $watch = Watch::factory()->create();

        $response = $this->actingAs($user)->postJson('/api/auctions', [
            'watch_id' => $watch->id,
            'start_at' => now()->addMinutes(5)->toISOString(),
            'ends_at' => now()->addHour()->toISOString(),
            'starting_bid' => '125.50',
            'min_bid_increment' => '7.25',
        ]);

        $response->assertCreated()
            ->assertJsonPath('current_bid', '125.50')
            ->assertJsonPath('starting_bid', '125.50')
            ->assertJsonPath('min_bid_increment', '7.25');
    }

    public function test_bid_must_meet_the_auction_minimum_increment(): void
    {
        $user = User::factory()->create();
        $watch = Watch::factory()->create();
        $auction = Auction::create([
            'watch_id' => $watch->id,
            'current_bid' => 100,
            'starting_bid' => 100,
            'min_bid_increment' => 5,
            'start_at' => now()->subMinute(),
            'ends_at' => now()->addHour(),
            'verified' => true,
            'stream_status' => 'live',
        ]);

        $this->actingAs($user)
            ->postJson("/api/auctions/{$auction->id}/bid", ['bid' => 104.99])
            ->assertUnprocessable();

        $this->actingAs($user)
            ->postJson("/api/auctions/{$auction->id}/bid", ['bid' => 105])
            ->assertOk()
            ->assertJsonPath('current_bid', 105);
    }

    public function test_admin_can_end_an_auction_and_broadcast_the_closed_state(): void
    {
        Event::fake([AuctionEnded::class]);
        $user = $this->createAdminUser();
        $watch = Watch::factory()->create();
        $auction = Auction::create([
            'watch_id' => $watch->id,
            'current_bid' => 100,
            'starting_bid' => 100,
            'min_bid_increment' => 5,
            'start_at' => now()->subMinute(),
            'ends_at' => now()->addHour(),
            'verified' => true,
            'stream_status' => 'live',
        ]);

        $this->actingAs($user)
            ->postJson("/api/auctions/{$auction->id}/end")
            ->assertOk()
            ->assertJsonPath('stream_status', 'ended');

        $this->assertDatabaseHas('auctions', [
            'id' => $auction->id,
            'stream_status' => 'ended',
        ]);
        Event::assertDispatched(AuctionEnded::class);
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
