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
        Schema::table('auctions', function (Blueprint $table) {
            // Add new timing and stream fields
            $table->timestamp('start_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->string('background_image')->nullable()->default('auctions/background_images/default.webp');
            $table->string('stream_url')->nullable();
            $table->enum('stream_status', ['live', 'scheduled', 'ended'])->default('scheduled');

            // Remove old time columns
            $table->dropColumn(['hour_left', 'minute_left']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('auctions', function (Blueprint $table) {
            // Revert to old columns
            $table->integer('hour_left')->default(0);
            $table->integer('minute_left')->default(0);

            // Drop the new columns
            $table->dropColumn(['start_at', 'ends_at', 'stream_url', 'stream_status']);
        });
    }
};
