<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Verified-buyer ratings: one per customer per watch. Additive only.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('watch_ratings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('watch_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('rating'); // 1 to 5
            $table->text('comment')->nullable();
            $table->timestamps();

            $table->unique(['watch_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('watch_ratings');
    }
};
