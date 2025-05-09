<?php

namespace Database\Factories;

use App\Models\Watch;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Technical_data>
 */
class Technical_dataFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'watch_id' => Watch::factory(),
            'reference' => fake()->word(),
            'case_diameter' => fake()->word(),
            'case_thickness' => fake()->word(),
            'water_resistance' => fake()->word(),
            'movement' => fake()->word(),
            'battery_life' => fake()->word(),
            'crystal' => fake()->word(),
            'weight' => fake()->word(),
            'between_lugs' => fake()->word(),
            'lug_to_lug' => fake()->word(),
            'dial_color' => fake()->word(),
            'features' => fake()->word(),
        ];
    }
}
