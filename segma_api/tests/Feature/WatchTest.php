<?php

namespace Tests\Feature;

use Tests\TestCase;

class WatchTest extends TestCase
{
    public function test_public_watches_endpoint_returns_success(): void
    {
        $response = $this->getJson('/api/watches');

        $response->assertStatus(200);
    }

    public function test_public_categories_endpoint_returns_success(): void
    {
        $response = $this->getJson('/api/categories');

        $response->assertStatus(200);
    }
}
