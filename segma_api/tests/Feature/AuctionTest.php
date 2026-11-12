<?php

namespace Tests\Feature;

use Tests\TestCase;

class AuctionTest extends TestCase
{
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
}
