<?php

namespace Database\Seeders;

use App\Models\CaseMaterial;
use App\Models\Category;
use App\Models\Technical_data;
use App\Models\User;
use App\Models\Watch;
use App\Models\Watch_image;
use App\Models\Watch_video;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        Category::factory(10)->create();
        CaseMaterial::factory(10)->create();
        Watch::factory(10)->create();
        Technical_data::factory(10)->create();
        Watch_image::factory(10)->create();
        Watch_video::factory(10)->create();
       

       
    }
}
