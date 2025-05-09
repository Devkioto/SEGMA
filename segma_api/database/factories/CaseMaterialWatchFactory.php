<?php

namespace Database\Factories;

use App\Models\CaseMaterial;
use App\Models\Watch;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Model>
 */
class CaseMaterialWatchFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'case_material_id' =>CaseMaterial::factory(),
            'watch_id' => Watch::factory(),
        ];
    }
}
