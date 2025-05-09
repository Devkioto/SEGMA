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
            $table->string('brand',100);
            $table->decimal('price');
            $table->float('review');
            $table->string('color');
            $table->string('made_in',100);
            $table->string('warranty',100);
            $table->integer('stock');
            $table->date('release_date');
            $table->text('description');
            $table->string('main_img',255);
            $table->string('serial_number',255);
            $table->string('bracelet_material',45);
            $table->string('bracelet_clasp_type',45);
            $table->timestamps();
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
