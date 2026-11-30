<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Bidder protection (additive only, nothing existing is changed or removed):
 * - users.bidding_limit: the most a user may bid, set by an admin (null = cannot bid yet)
 * - identity_verifications: ID card / passport checks submitted by users, reviewed by admins
 * - bids: every bid placed, so admins can see the history and cancel a fake bid
 */
return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('users', 'bidding_limit')) {
            Schema::table('users', function (Blueprint $table) {
                $table->decimal('bidding_limit', 12, 2)->nullable()->after('is_pro');
            });
        }

        if (!Schema::hasTable('identity_verifications')) {
            Schema::create('identity_verifications', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->string('status', 20)->default('pending'); // pending | approved | rejected
                $table->string('legal_first_name', 100);
                $table->string('legal_last_name', 100);
                $table->date('date_of_birth');
                $table->string('nationality', 100);
                $table->string('phone', 40);
                $table->string('address_line', 255);
                $table->string('city', 100);
                $table->string('postal_code', 20)->nullable();
                $table->string('country', 100);
                $table->string('document_type', 20); // id_card | passport | driver_license
                $table->text('document_number');     // encrypted
                $table->date('document_expiry')->nullable();
                // Encrypted files on the private "identity" disk, never public
                $table->string('document_front_path');
                $table->string('document_back_path')->nullable();
                $table->string('selfie_path');
                $table->timestamp('terms_accepted_at');
                $table->string('submitted_ip', 45)->nullable();
                $table->string('submitted_user_agent', 255)->nullable();
                $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('reviewed_at')->nullable();
                $table->string('rejection_reason', 500)->nullable();
                $table->timestamps();
                $table->index(['user_id', 'status']);
                $table->index('status');
            });
        }

        if (!Schema::hasTable('bids')) {
            Schema::create('bids', function (Blueprint $table) {
                $table->id();
                $table->foreignId('auction_id')->constrained()->cascadeOnDelete();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->decimal('amount', 12, 2);
                $table->decimal('previous_amount', 12, 2);
                $table->string('ip', 45)->nullable();
                $table->string('user_agent', 255)->nullable();
                $table->string('status', 20)->default('active'); // active | cancelled
                $table->foreignId('cancelled_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('cancelled_at')->nullable();
                $table->string('cancel_reason', 500)->nullable();
                $table->timestamps();
                $table->index(['auction_id', 'status']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('bids');
        Schema::dropIfExists('identity_verifications');
        if (Schema::hasColumn('users', 'bidding_limit')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('bidding_limit');
            });
        }
    }
};
