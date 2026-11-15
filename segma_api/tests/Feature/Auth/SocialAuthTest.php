<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Laravel\Socialite\Contracts\Provider;
use Laravel\Socialite\Contracts\User as SocialiteUser;
use Laravel\Socialite\Facades\Socialite;
use Mockery;
use Tests\TestCase;

class SocialAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_google_login_does_not_send_a_password_reset_email(): void
    {
        $this->assertSocialLoginDoesNotSendPasswordReset('google');
    }

    public function test_facebook_login_does_not_send_a_password_reset_email(): void
    {
        $this->assertSocialLoginDoesNotSendPasswordReset('facebook');
    }

    private function assertSocialLoginDoesNotSendPasswordReset(string $providerName): void
    {
        Notification::fake();

        $user = User::factory()->create([
            'password' => null,
            'profile_img' => 'https://example.com/avatar.png',
        ]);

        $socialUser = Mockery::mock(SocialiteUser::class);
        $socialUser->shouldReceive('getEmail')->andReturn($user->email);
        $socialUser->shouldReceive('getName')->andReturn($user->first_name);
        $socialUser->shouldReceive('getId')->andReturn($providerName . '-user-id');
        $socialUser->shouldReceive('getAvatar')->andReturn('https://example.com/avatar.png');

        $provider = Mockery::mock(Provider::class);
        $provider->shouldReceive('user')->once()->andReturn($socialUser);
        Socialite::shouldReceive('driver')->with($providerName)->once()->andReturn($provider);

        $this->get("/login/{$providerName}/callback")
            ->assertRedirect(config('app.frontend_url'));

        Notification::assertNotSentTo($user, ResetPassword::class);
    }
}
