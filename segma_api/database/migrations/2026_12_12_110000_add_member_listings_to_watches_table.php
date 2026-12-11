<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Members can sell their own watches. Additive only: new nullable columns,
 * existing SEGMA watches keep NULL everywhere (= sold by SEGMA).
 *
 * listing_status: pending | approved | rejected | sold | withdrawn
 * payout_status:  due | paid (after a member's watch is sold)
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('watches', function (Blueprint $table) {
            $table->foreignId('seller_id')->nullable()->after('id')->constrained('users')->nullOnDelete();
            $table->string('listing_status', 20)->nullable()->after('status')->index();
            $table->text('listing_note')->nullable()->after('listing_status');
            $table->timestamp('listing_reviewed_at')->nullable()->after('listing_note');
            $table->decimal('payout_amount', 12, 2)->nullable()->after('listing_reviewed_at');
            $table->string('payout_status', 20)->nullable()->after('payout_amount');
            $table->timestamp('paid_out_at')->nullable()->after('payout_status');
        });
    }

    public function down(): void
    {
        Schema::table('watches', function (Blueprint $table) {
            $table->dropConstrainedForeignId('seller_id');
            $table->dropIndex(['listing_status']);
            $table->dropColumn(['listing_status', 'listing_note', 'listing_reviewed_at', 'payout_amount', 'payout_status', 'paid_out_at']);
        });
    }
};
