<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('auctions', function (Blueprint $table) {
            $table->decimal('starting_bid', 12, 2)->default(0);
            $table->decimal('min_bid_increment', 12, 2)->default(1);
        });

        DB::table('auctions')->update([
            'starting_bid' => DB::raw('current_bid'),
        ]);
    }

    public function down(): void
    {
        Schema::table('auctions', function (Blueprint $table) {
            $table->dropColumn(['starting_bid', 'min_bid_increment']);
        });
    }
};
