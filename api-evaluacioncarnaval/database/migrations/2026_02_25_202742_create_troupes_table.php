<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('troupes', function (Blueprint $table) {
            $table->id();
            $table->string('name', 160);
            $table->string('representative', 160)->nullable();

            // número_participante por categoría (usualmente se repite entre categorías? aquí lo hacemos único por categoría)
            $table->unsignedInteger('parade_number');

            $table->foreignId('category_id')->constrained()->cascadeOnDelete();

            $table->timestamps();

            $table->unique(['category_id', 'parade_number']);
            $table->index(['category_id', 'name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('troupes');
    }
};
