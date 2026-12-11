<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Order;
use App\Models\User;
use App\Models\Watch;
use App\Services\CheckoutService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class MemberListingTest extends TestCase
{
    use RefreshDatabase;

    private array $uploaded = [];

    protected function tearDown(): void
    {
        foreach (Watch::all() as $w) {
            @unlink(storage_path('app/public/' . $w->main_img));
        }
        parent::tearDown();
    }

    private function verifiedMember(): User
    {
        $user = User::factory()->create();
        DB::table('identity_verifications')->insert([
            'user_id' => $user->id,
            'status' => 'approved',
            'legal_first_name' => 'A', 'legal_last_name' => 'B',
            'date_of_birth' => '1990-01-01', 'nationality' => 'MA', 'phone' => '+212600000000',
            'address_line' => '1 Street', 'city' => 'Rabat', 'country' => 'Morocco',
            'document_type' => 'id_card', 'document_number' => encrypt('X1'),
            'document_front_path' => 'f.jpg', 'selfie_path' => 's.jpg',
            'terms_accepted_at' => now(), 'created_at' => now(), 'updated_at' => now(),
        ]);
        return $user;
    }

    private function admin(): User
    {
        $admin = User::factory()->create();
        Admin::create(['name' => $admin->first_name, 'email' => $admin->email, 'password' => Hash::make('x'), 'role' => 'admin']);
        return $admin;
    }

    private function listingPayload(array $overrides = []): array
    {
        $collection = Category::factory()->create();
        return array_merge([
            'title' => 'Speedmaster Moonwatch',
            'collection_id' => $collection->id,
            'price' => 6500,
            'condition' => 'pre_owned',
            'box_papers' => 'full_set',
            'gender' => '1',
            'serial_number' => 'SN-12345',
            'case_diameter' => '42',
            'dial_color' => 'Black',
            'description' => 'Bought in 2019, worn on weekends only, serviced last year. Comes with box and papers.',
            'main_img' => UploadedFile::fake()->image('watch.jpg', 900, 900),
        ], $overrides);
    }

    private function createListing(User $seller): Watch
    {
        $this->actingAs($seller)
            ->post('/api/my/listings', $this->listingPayload(), ['Accept' => 'application/json'])
            ->assertCreated();
        return Watch::latest('id')->first();
    }

    public function test_unverified_member_cannot_list_a_watch(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post('/api/my/listings', $this->listingPayload(), ['Accept' => 'application/json'])
            ->assertForbidden();

        $this->actingAs($user)->getJson('/api/my/listings')->assertOk()->assertJsonPath('can_sell', false);
    }

    public function test_listing_is_hidden_until_an_admin_approves_it(): void
    {
        $seller = $this->verifiedMember();
        $watch = $this->createListing($seller);

        $this->assertSame('pending', $watch->listing_status);
        $this->assertSame('draft', $watch->status);
        $this->assertSame(1, (int) $watch->stock);
        $this->assertSame($seller->id, $watch->seller_id);

        // Not public yet
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/watches')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson("/api/watches/{$watch->id}")->assertNotFound();

        // The seller can preview it
        $this->actingAs($seller)->getJson("/api/watches/{$watch->id}")->assertOk()
            ->assertJsonPath('seller.type', 'member')
            ->assertJsonPath('listing_status', 'pending');

        // The admin approves it
        $this->actingAs($this->admin())
            ->patchJson("/api/admin/listings/{$watch->id}", ['action' => 'approve'])
            ->assertOk()->assertJsonPath('listing.listing_status', 'approved');

        $this->app['auth']->forgetGuards();
        $this->getJson('/api/watches?seller=members')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.seller.type', 'member')
            ->assertJsonPath('data.0.serial_number', null);
        $this->getJson('/api/watches?seller=segma')->assertOk()->assertJsonCount(0, 'data');

        $this->assertDatabaseHas('segma_notifications', ['user_id' => $seller->id, 'type' => 'listing_update']);
    }

    public function test_rejecting_needs_a_note_for_the_seller(): void
    {
        $watch = $this->createListing($this->verifiedMember());
        $admin = $this->admin();

        $this->actingAs($admin)->patchJson("/api/admin/listings/{$watch->id}", ['action' => 'reject'])
            ->assertUnprocessable()->assertJsonValidationErrors(['note']);

        $this->actingAs($admin)->patchJson("/api/admin/listings/{$watch->id}", ['action' => 'reject', 'note' => 'Please add a photo of the caseback.'])
            ->assertOk()->assertJsonPath('listing.listing_status', 'rejected');

        $this->assertSame('draft', $watch->fresh()->status);
    }

    public function test_members_cannot_review_or_touch_other_listings(): void
    {
        $watch = $this->createListing($this->verifiedMember());
        $other = $this->verifiedMember();

        $this->actingAs($other)->patchJson("/api/admin/listings/{$watch->id}", ['action' => 'approve'])->assertForbidden();
        $this->actingAs($other)->postJson("/api/my/listings/{$watch->id}/withdraw")->assertForbidden();
        $this->actingAs($other)->patchJson("/api/my/listings/{$watch->id}/price", ['price' => 100])->assertForbidden();
    }

    public function test_seller_can_change_the_price_and_withdraw(): void
    {
        $seller = $this->verifiedMember();
        $watch = $this->createListing($seller);

        $this->actingAs($seller)->patchJson("/api/my/listings/{$watch->id}/price", ['price' => 5900])
            ->assertOk()->assertJsonPath('listing.price', 5900);

        $this->actingAs($seller)->postJson("/api/my/listings/{$watch->id}/withdraw")
            ->assertOk()->assertJsonPath('listing.listing_status', 'withdrawn');
    }

    public function test_paying_for_a_member_watch_marks_it_sold_with_a_payout_due(): void
    {
        $seller = $this->verifiedMember();
        $watch = $this->createListing($seller);
        $watch->update(['listing_status' => 'approved', 'status' => 'published']);

        $buyer = User::factory()->create();
        $order = Order::create(['user_id' => $buyer->id, 'status' => 'pending', 'shipping_address' => '1 Street']);
        DB::table('order_items')->insert([
            'order_id' => $order->id, 'watch_id' => $watch->id, 'price' => 6500, 'quantity' => 1,
            'created_at' => now(), 'updated_at' => now(),
        ]);

        // The payment code uses MySQL's GREATEST(); teach the SQLite test database it
        $pdo = DB::connection()->getPdo();
        if (method_exists($pdo, 'sqliteCreateFunction')) {
            $pdo->sqliteCreateFunction('GREATEST', fn (...$v) => max($v));
        }

        $service = app(CheckoutService::class);
        $intent = (object) [
            'id' => 'pi_test_1',
            'status' => 'succeeded',
            'amount' => $service->orderAmount($order),
            'currency' => 'usd',
            'receipt_email' => $buyer->email,
            'metadata' => (object) ['order_id' => $order->id],
        ];
        $service->markPaid($intent);

        $watch->refresh();
        $this->assertSame('sold', $watch->listing_status);
        $this->assertSame('due', $watch->payout_status);
        $this->assertEquals(5850.00, (float) $watch->payout_amount); // 10% commission

        // The admin marks the seller as paid
        $this->actingAs($this->admin())->postJson("/api/admin/listings/{$watch->id}/paid-out")
            ->assertOk()->assertJsonPath('listing.payout_status', 'paid');
    }
}
