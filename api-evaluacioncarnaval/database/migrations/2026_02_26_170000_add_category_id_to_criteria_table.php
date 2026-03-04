<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('criteria', function (Blueprint $table) {
            $table->foreignId('category_id')->nullable()->after('id')->constrained('categories')->nullOnDelete();

            $table->dropUnique(['name']);
            $table->unique(['category_id', 'name']);
        });
    }

    public function down(): void
    {
        Schema::table('criteria', function (Blueprint $table) {
            $table->dropUnique(['category_id', 'name']);
            $table->unique('name');
            $table->dropConstrainedForeignId('category_id');
        });
    }
};
