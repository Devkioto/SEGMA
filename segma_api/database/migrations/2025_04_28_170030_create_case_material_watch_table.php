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
        Schema::create('case_material_watch', function (Blueprint $table) {
            $table->foreignId('case_material_id')
                ->constrained('case_materials')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();
            $table->foreignId('watch_id')
                ->constrained('watches')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();
            $table->primary(['case_material_id', 'watch_id']);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('case_material_watch');
    }
};
