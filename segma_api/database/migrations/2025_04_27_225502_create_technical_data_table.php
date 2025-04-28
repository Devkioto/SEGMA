<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('technical_data', function (Blueprint $table) {
            $table->id();
            $table->foreignId('watch_id')
                ->constrained('watches')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();
            $table->string('reference', 255);
            $table->string('case_diameter',100);
            $table->string('case_thickness',100);
            $table->string('water_resistance',100);
            $table->string('movement',100);
            $table->string('battery_life',100);
            $table->string('crystal',100);
            $table->string('weight',100);
            $table->string('between_lugs',100);
            $table->string('lug_to_lug',100);
            $table->string('dial_color',100);
            $table->string('features',200);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('technical_data');
    }
};
