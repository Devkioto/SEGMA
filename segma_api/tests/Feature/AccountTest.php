<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_update_a_profile(): void
    {
        $this->patchJson('/api/user/profile', ['first_name' => 'X'])->assertUnauthorized();
    }

    public function test_user_saves_their_details_and_phone(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->patchJson('/api/user/profile', [
            'title' => 'Ms',
            'first_name' => 'Sara',
            'last_name' => 'Kadi',
            'birth_date' => '1995-04-12',
            'country_region' => 'Morocco',
            'phone' => '+212 600 000 000',
            'language' => 'fr',
        ])->assertOk()
            ->assertJsonPath('first_name', 'Sara')
            ->assertJsonPath('phone', '+212 600 000 000')
            ->assertJsonPath('birth_date', '1995-04-12');

        $user->refresh();
        $this->assertSame('Kadi', $user->last_name);
        $this->assertSame('fr', $user->language);
    }

    public function test_profile_rejects_bad_values(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->patchJson('/api/user/profile', [
            'first_name' => '',
            'title' => 'King',
            'phone' => 'call me',
            'birth_date' => now()->subYears(5)->toDateString(),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['first_name', 'title', 'phone', 'birth_date']);
    }

    public function test_user_cannot_change_their_email_or_pro_status_here(): void
    {
        $user = User::factory()->create(['email' => 'me@example.com']);

        $this->actingAs($user)->patchJson('/api/user/profile', [
            'first_name' => 'Me',
            'email' => 'other@example.com',
            'is_pro' => true,
        ])->assertOk();

        $user->refresh();
        $this->assertSame('me@example.com', $user->email);
        $this->assertFalse((bool) $user->is_pro);
    }

    public function test_password_change_needs_the_current_password(): void
    {
        $user = User::factory()->create(); // password: "password"

        $this->actingAs($user)->putJson('/api/user/password', [
            'current_password' => 'wrong',
            'password' => 'NewPass123',
            'password_confirmation' => 'NewPass123',
        ])->assertUnprocessable()->assertJsonValidationErrors(['current_password']);

        $this->actingAs($user)->putJson('/api/user/password', [
            'current_password' => 'password',
            'password' => 'NewPass123',
            'password_confirmation' => 'NewPass123',
        ])->assertOk();

        $this->assertTrue(Hash::check('NewPass123', $user->fresh()->password));
    }

    public function test_google_user_without_password_can_set_one(): void
    {
        $user = User::factory()->create(['password' => null, 'google_id' => 'g-1']);

        $this->actingAs($user)->getJson('/api/user')->assertJsonPath('has_password', false);

        $this->actingAs($user)->putJson('/api/user/password', [
            'password' => 'NewPass123',
            'password_confirmation' => 'NewPass123',
        ])->assertOk();

        $this->assertTrue(Hash::check('NewPass123', $user->fresh()->password));
    }

    public function test_user_uploads_a_profile_photo(): void
    {
        $user = User::factory()->create(['google_id' => 'g-2', 'profile_img' => 'https://lh3.googleusercontent.com/a/x=s96-c']);

        $response = $this->actingAs($user)->post('/api/user/avatar', [
            'avatar' => UploadedFile::fake()->image('me.jpg', 800, 600),
        ], ['Accept' => 'application/json'])->assertOk();

        $this->assertStringContainsString('/storage/users/images/', $response->json('avatar'));
        @unlink(storage_path('app/public/' . $user->fresh()->profile_img));
    }
}
