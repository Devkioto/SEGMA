<?php

namespace Tests\Feature;

use Tests\TestCase;

class PaymentWebhookTest extends TestCase
{
    public function test_webhook_returns_500_when_secret_not_configured(): void
    {
        $response = $this->postJson('/api/stripe/webhook', [], [
            'Stripe-Signature' => 'invalid',
        ]);

        $response->assertStatus(500);
        $response->assertJson(['error' => 'Webhook not configured']);
    }

    public function test_webhook_endpoint_is_reachable(): void
    {
        $response = $this->postJson('/api/stripe/webhook');

        $response->assertStatus(500);
    }
}
