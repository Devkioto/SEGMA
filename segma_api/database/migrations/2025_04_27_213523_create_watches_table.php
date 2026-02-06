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
        Schema::create('watches', function (Blueprint $table) {
            $table->id();
            $table->string('title',200);
            $table->string('subTitle',200);
            $table->decimal('price');
            $table->float('review');
            $table->string('color');
            $table->string('made_in',100);
            $table->string('warranty',100);
            $table->integer('stock');
            $table->string('size', 45);
            $table->date('release_date');
            $table->text('description');
            $table->string('main_img',255);
            $table->string('serial_number',255);
            $table->tinyInteger('gender');
            $table->timestamps();
            
            // Add indexes for faster queries
            $table->index('price');
            $table->index('release_date');
            $table->index('stock');
            $table->index('created_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('watches');
    }
};
