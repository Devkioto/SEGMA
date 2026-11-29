<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Two-piece strap photos (upper piece and lower piece with the holes), shot on
 * the same transparent canvas as the "watch without strap" image, so the site
 * can assemble watch + strap automatically. The single strap photo becomes
 * optional when both pieces are given. Additive / widening only.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('straps', function (Blueprint $table) {
            $table->string('image_upper')->nullable()->after('image'); // 12 o'clock piece
            $table->string('image_lower')->nullable()->after('image_upper'); // 6 o'clock piece (holes)
            $table->string('image')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('straps', function (Blueprint $table) {
            $table->dropColumn(['image_upper', 'image_lower']);
        });
        // "image" is left nullable: making it required again could fail for
        // straps that only have the two pieces.
    }
};
