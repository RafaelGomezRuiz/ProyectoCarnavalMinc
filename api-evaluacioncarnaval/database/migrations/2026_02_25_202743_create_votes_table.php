<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('votes', function (Blueprint $table) {
            $table->id();

            $table->foreignId('judge_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('troupe_id')->constrained()->cascadeOnDelete();
            $table->foreignId('criterion_id')->constrained()->cascadeOnDelete();

            $table->unsignedTinyInteger('score'); // 1-10 (validación + check en SQL)

            $table->timestamps();

            $table->unique(['judge_id', 'troupe_id', 'criterion_id']);
            $table->index(['troupe_id', 'criterion_id']);
        });

        // CHECK constraint (PostgreSQL OK, MySQL 8.0.16+ OK; si falla en MySQL viejo, ver Fix 2)
        $driver = DB::getDriverName();

        if ($driver === 'pgsql') {
            DB::statement('ALTER TABLE votes ADD CONSTRAINT votes_score_range CHECK (score >= 1 AND score <= 10)');
        } elseif ($driver === 'mysql') {
            // MySQL: en versiones modernas funciona, en antiguas puede ignorarse o fallar
            DB::statement('ALTER TABLE votes ADD CONSTRAINT votes_score_range CHECK (score >= 1 AND score <= 10)');
        }
    }

    public function down(): void
    {
        // Intentar dropear constraint antes de borrar la tabla (según motor)
        $driver = DB::getDriverName();

        if ($driver === 'pgsql') {
            DB::statement('ALTER TABLE votes DROP CONSTRAINT IF EXISTS votes_score_range');
        } elseif ($driver === 'mysql') {
            // En MySQL, DROP CHECK varía según versión; si da problema, comenta esta línea.
            DB::statement('ALTER TABLE votes DROP CHECK votes_score_range');
        }

        Schema::dropIfExists('votes');
    }
};
