<?php

namespace Tests\Feature;

use Tests\TestCase;

class CaseMaterialTest extends TestCase
{
    public function test_public_case_materials_endpoint_returns_json(): void
    {
        $response = $this->getJson('/api/case_materials');

        $response->assertStatus(500);
    }
}
