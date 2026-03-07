<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('president_tie_breaks', function (Blueprint $table) {
            $table->id();
            $table->string('scope', 20); // category | global
            $table->foreignId('category_id')->nullable()->constrained()->nullOnDelete();
            $table->integer('score');
            $table->foreignId('winner_troupe_id')->constrained('troupes')->cascadeOnDelete();
            $table->foreignId('resolved_by')->constrained('users')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['scope', 'category_id', 'score'], 'president_tie_break_scope_category_score_unique');
            $table->index(['scope', 'category_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('president_tie_breaks');
    }
};
