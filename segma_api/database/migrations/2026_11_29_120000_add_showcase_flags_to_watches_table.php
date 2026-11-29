<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Admin-controlled homepage showcase flags ("Exclusive" and "New Arrivals").
     */
    public function up(): void
    {
        Schema::table('watches', function (Blueprint $table) {
            $table->boolean('is_exclusive')->default(false)->index();
            $table->boolean('is_new_arrival')->default(false)->index();
        });

        // Keep the homepage populated after deploy: pre-select (at most 10 each)
        // the watches the old automatic rules showed
        // ("Exclusive" category / released in the last year).
        $limit = 10; // App\Models\Watch::SHOWCASE_LIMIT at the time of writing

        $exclusiveIds = DB::table('watches')
            ->whereIn('id', DB::table('category_watch')
                ->join('categories', 'categories.id', '=', 'category_watch.category_id')
                ->where('categories.name', 'Exclusive')
                ->select('category_watch.watch_id'))
            ->orderByDesc('updated_at')
            ->limit($limit)
            ->pluck('id');
        DB::table('watches')->whereIn('id', $exclusiveIds)->update(['is_exclusive' => true]);

        $newIds = DB::table('watches')
            ->where('release_date', '>=', now()->subYear())
            ->orderByDesc('release_date')
            ->limit($limit)
            ->pluck('id');
        DB::table('watches')->whereIn('id', $newIds)->update(['is_new_arrival' => true]);
    }

    public function down(): void
    {
        Schema::table('watches', function (Blueprint $table) {
            $table->dropIndex(['is_exclusive']);
            $table->dropIndex(['is_new_arrival']);
            $table->dropColumn(['is_exclusive', 'is_new_arrival']);
        });
    }
};
