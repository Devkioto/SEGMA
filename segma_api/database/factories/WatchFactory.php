<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Watch>
 */
class WatchFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->word(),
            'subTitle' => fake()->word(),
            'price' => fake()->randomFloat(2, 100, 10000),
            'review' => fake()->numberBetween(0, 5),
            'color' => fake()->randomElement(['black', 'white', 'red']),
            'made_in' => fake()->word(),
            'warranty' => fake()->numberBetween(1, 10),
            'stock' => fake()->numberBetween(1, 100),
            'release_date' => fake()->date(),
            'description' => fake()->text(),
            'main_img' => fake()->imageUrl(),
            'serial_number' => fake()->unique()->word(),
            'Size' => fake()->randomElement(['bald', 'discreet']),
            'case_material' => fake()->randomElement(['gold', 'silver', 'titanium']),

        ];
    }
}
