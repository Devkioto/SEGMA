<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Strap library (each strap added once, used on many watches), the link
 * between watches and their compatible straps (with an optional photo of the
 * watch on that strap), and a "watch without strap" image. Additive only.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('straps', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);                  // e.g. Two-piece strap
            $table->string('description', 255)->nullable(); // e.g. Dark blue alligator leather strap with pin buckle
            $table->string('reference', 100)->nullable();  // e.g. 032CUZ002757
            $table->string('material', 30);                // leather | alligator | rubber | fabric | steel | gold | titanium | ceramic | other
            $table->string('color_name', 50)->nullable();  // e.g. Dark blue
            $table->string('color_hex', 7)->nullable();    // e.g. #1F2A44
            $table->string('clasp', 30)->nullable();       // pin_buckle | folding_clasp | deployant | other
            $table->string('image');                       // straps/images/....webp
            $table->timestamps();
        });

        Schema::create('watch_strap', function (Blueprint $table) {
            $table->id();
            $table->foreignId('watch_id')->constrained()->cascadeOnDelete();
            // A strap that is linked to watches cannot be deleted (checked in the controller too)
            $table->foreignId('strap_id')->constrained()->restrictOnDelete();
            $table->boolean('is_default')->default(false);
            $table->string('worn_image')->nullable();      // photo of this watch on this strap
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
            $table->unique(['watch_id', 'strap_id']);
        });

        Schema::table('watches', function (Blueprint $table) {
            $table->string('head_img')->nullable()->after('main_img'); // watch without strap (transparent PNG)
        });
    }

    public function down(): void
    {
        Schema::table('watches', function (Blueprint $table) {
            $table->dropColumn('head_img');
        });
        Schema::dropIfExists('watch_strap');
        Schema::dropIfExists('straps');
    }
};
