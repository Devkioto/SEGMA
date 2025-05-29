<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            
            // User relationship (nullable for guest checkouts)
            $table->foreignId('user_id')
                  ->nullable()
                  ->constrained()
                  ->onDelete('set null');
            
            // Stripe data
            $table->string('stripe_id')->unique();
            $table->integer('amount'); // Amount in cents
            $table->string('currency', 3)->default('usd');
            
            // Payment status (succeeded, failed, pending, etc.)
            $table->string('status');
            
            // Customer info
            $table->string('email');
            $table->string('billing_name')->nullable();
            $table->text('billing_address')->nullable();
            
            // Additional data
            $table->json('data')->nullable(); // Raw Stripe response
            
            // Order reference (if you have orders table)
            $table->foreignId('order_id')
                  ->nullable()
                  ->constrained()
                  ->nullOnDelete();
            
            $table->timestamps();
            
            // Indexes for faster queries
            $table->index('user_id');
            $table->index('stripe_id');
            $table->index('status');
        });
    }

    public function down()
    {
        Schema::dropIfExists('payments');
    }
};

