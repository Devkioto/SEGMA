<?php

namespace Tests\Feature;

use App\Events\MessageSent;
use App\Models\Auction;
use App\Models\Message;
use App\Models\User;
use App\Models\Watch;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class MessageTest extends TestCase
{
    use RefreshDatabase;

    public function test_sending_a_message_returns_user_details_and_broadcasts_it(): void
    {
        Event::fake([MessageSent::class]);
        $user = User::factory()->create();
        $auction = $this->createAuction();

        $this->actingAs($user)
            ->postJson('/api/messages', [
                'auction_id' => $auction->id,
                'content' => 'Hello from the auction chat',
            ])
            ->assertOk()
            ->assertJsonPath('content', 'Hello from the auction chat')
            ->assertJsonPath('user.id', $user->id);

        Event::assertDispatched(MessageSent::class);
    }

    public function test_auction_message_history_returns_a_message_array(): void
    {
        $user = User::factory()->create();
        $auction = $this->createAuction();
        Message::create([
            'auction_id' => $auction->id,
            'user_id' => $user->id,
            'content' => 'Previously sent message',
        ]);

        $this->actingAs($user)
            ->getJson("/api/auctions/{$auction->id}/messages")
            ->assertOk()
            ->assertJsonPath('0.content', 'Previously sent message');
    }

    private function createAuction(): Auction
    {
        $watch = Watch::factory()->create();

        return Auction::create([
            'watch_id' => $watch->id,
            'current_bid' => 100,
            'starting_bid' => 100,
            'min_bid_increment' => 1,
            'start_at' => now()->subMinute(),
            'ends_at' => now()->addHour(),
            'verified' => true,
            'stream_status' => 'live',
        ]);
    }
}
