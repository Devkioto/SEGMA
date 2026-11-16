<?php

namespace Tests\Feature;

use App\Models\Technical_data;
use App\Models\Admin;
use App\Models\User;
use App\Models\Watch;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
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

    public function test_public_watch_list_supports_search_and_stock_filters(): void
    {
        Watch::factory()->create([
            'title' => 'Filterable watch',
            'stock' => 2,
        ]);
        Watch::factory()->create([
            'title' => 'Another watch',
            'stock' => 2,
        ]);
        Watch::factory()->create([
            'title' => 'Filterable out-of-stock watch',
            'stock' => 0,
        ]);

        $this->getJson('/api/watches?search=Filterable&stock_status=low&limit=1')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.title', 'Filterable watch');
    }

    public function test_admin_can_update_watch_through_multipart_method_override(): void
    {
        $watch = Watch::factory()->create([
            'title' => 'Original watch',
            'size' => 'Bold',
        ]);
        $admin = User::factory()->create();
        Admin::create([
            'name' => $admin->first_name,
            'email' => $admin->email,
            'password' => Hash::make('test-password'),
            'role' => 'admin',
        ]);

        $this->actingAs($admin)
            ->post("/api/watches/{$watch->id}", [
                '_method' => 'PUT',
                'title' => 'Updated watch',
                'size' => 'Discreet',
                'dial_color' => '#000000',
                'features_present' => '1',
                'case_materials_present' => '1',
                'technicalData' => [
                    'reference' => 'EDIT-REF-100',
                    'case_diameter' => '40 mm',
                    'case_thickness' => '10 mm',
                    'water_resistance' => '100 m',
                    'movement' => 'Automatic',
                    'battery_life' => 'N/A',
                    'crystal' => 'Sapphire',
                    'weight' => '120 g',
                ],
            ])
            ->assertOk()
            ->assertJsonPath('title', 'Updated watch')
            ->assertJsonPath('size', 'Discreet');

        $this->assertDatabaseHas('watches', [
            'id' => $watch->id,
            'title' => 'Updated watch',
            'size' => 'Discreet',
        ]);

        $this->actingAs($admin)
            ->getJson('/api/admin/activity')
            ->assertOk()
            ->assertJsonFragment([
                'action' => 'watch.updated',
                'subject_type' => 'watch',
                'subject_label' => 'Updated watch',
            ]);
    }

    public function test_non_admin_cannot_create_update_or_delete_watches(): void
    {
        $user = User::factory()->create();
        $watch = Watch::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/watches', [])
            ->assertForbidden();

        $this->actingAs($user)
            ->post("/api/watches/{$watch->id}", [
                '_method' => 'PUT',
                'title' => 'Unauthorized update',
            ])
            ->assertForbidden();

        $this->actingAs($user)
            ->deleteJson("/api/watches/{$watch->id}")
            ->assertForbidden();
    }

    public function test_public_categories_endpoint_returns_success(): void
    {
        $response = $this->getJson('/api/categories');

        $response->assertStatus(200);
    }
}
