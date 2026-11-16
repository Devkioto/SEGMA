<?php

namespace Tests\Feature;

use App\Models\Technical_data;
use App\Models\Watch;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WatchTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_watches_endpoint_returns_success(): void
    {
        $response = $this->getJson('/api/watches');

        $response->assertStatus(200);
    }

    public function test_watches_endpoint_includes_technical_data_for_details(): void
    {
        $watch = Watch::factory()->create();
        Technical_data::factory()->create([
            'watch_id' => $watch->id,
            'reference' => 'TEST-REF-100',
            'case_diameter' => '42 mm',
        ]);

        $this->getJson('/api/watches?type=all&number=10')
            ->assertOk()
            ->assertJsonPath('data.0.technical_data.reference', 'TEST-REF-100')
            ->assertJsonPath('data.0.technical_data.case_diameter', '42 mm');
    }

    public function test_public_categories_endpoint_returns_success(): void
    {
        $response = $this->getJson('/api/categories');

        $response->assertStatus(200);
    }
}
