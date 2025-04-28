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
        Schema::create('auctions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('watch_id')
                ->constrained('watches')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();
            $table->float('current_bid')->default(0);
            $table->integer('number_of_bids')->default(0);
            $table->integer('hour_left');
            $table->integer('minute_left');
            $table->boolean('verified')->default(false);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('auctions');
    }
};
