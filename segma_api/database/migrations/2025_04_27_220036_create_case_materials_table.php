<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('case_materials', function (Blueprint $table) {
            // Add the missing columns
            $table->text('description')->nullable()->after('material');
            $table->string('path')->nullable()->after('description');
        });
    }

    public function down(): void
    {
        Schema::table('case_materials', function (Blueprint $table) {
            $table->dropColumn(['description', 'path']);
        });
    }
};