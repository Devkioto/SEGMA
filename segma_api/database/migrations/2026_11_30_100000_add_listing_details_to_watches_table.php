<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Luxury-listing details for watches. Additive / widening only: new nullable
 * columns, larger price and features limits, optional technical fields.
 * Existing values are not changed.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('watches', function (Blueprint $table) {
            $table->string('condition', 20)->nullable()->after('stock');          // new | unworn | pre_owned | vintage
            $table->string('box_papers', 20)->nullable()->after('condition');     // full_set | watch_only | box_only | papers_only
            $table->unsignedSmallInteger('production_year')->nullable()->after('release_date');
            $table->string('movement_type', 20)->nullable()->after('production_year'); // automatic | manual | quartz | spring_drive
            $table->string('calibre', 100)->nullable()->after('movement_type');
            $table->string('limited_edition', 50)->nullable()->after('calibre');  // e.g. "0123 / 1000"
            $table->decimal('retail_price', 12, 2)->nullable()->after('price');
            $table->string('status', 20)->default('published')->index()->after('is_new_arrival'); // published | draft

            // Widen: allow prices above 999,999.99; rating is optional (no fake reviews)
            $table->decimal('price', 12, 2)->change();
            $table->double('review')->nullable()->change();
        });

        Schema::table('technical_data', function (Blueprint $table) {
            // Specs are optional (dial colour stays required); features can be longer than 200 chars
            foreach (['reference', 'case_diameter', 'case_thickness', 'water_resistance', 'movement', 'battery_life', 'crystal', 'weight'] as $column) {
                $table->string($column, $column === 'reference' ? 255 : 100)->nullable()->change();
            }
            $table->string('features', 1000)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('watches', function (Blueprint $table) {
            $table->dropIndex(['status']);
            $table->dropColumn(['condition', 'box_papers', 'production_year', 'movement_type', 'calibre', 'limited_edition', 'retail_price', 'status']);
        });
        // The widened price/review/technical columns are intentionally left wide:
        // narrowing them again could fail or truncate data added since.
    }
};
