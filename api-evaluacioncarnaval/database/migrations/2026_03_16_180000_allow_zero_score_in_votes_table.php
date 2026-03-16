<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        $driver = DB::getDriverName();

        if ($driver === 'pgsql') {
            DB::statement('ALTER TABLE votes DROP CONSTRAINT IF EXISTS votes_score_range');
            DB::statement('ALTER TABLE votes ADD CONSTRAINT votes_score_range CHECK (score >= 0 AND score <= 10)');
            return;
        }

        if ($driver === 'mysql') {
            try {
                DB::statement('ALTER TABLE votes DROP CHECK votes_score_range');
            } catch (\Throwable $e) {
                // Ignore if the old check is absent or the engine handles it differently.
            }

            DB::statement('ALTER TABLE votes ADD CONSTRAINT votes_score_range CHECK (score >= 0 AND score <= 10)');
        }
    }

    public function down(): void
    {
        $driver = DB::getDriverName();

        if ($driver === 'pgsql') {
            DB::statement('ALTER TABLE votes DROP CONSTRAINT IF EXISTS votes_score_range');
            DB::statement('ALTER TABLE votes ADD CONSTRAINT votes_score_range CHECK (score >= 1 AND score <= 10)');
            return;
        }

        if ($driver === 'mysql') {
            try {
                DB::statement('ALTER TABLE votes DROP CHECK votes_score_range');
            } catch (\Throwable $e) {
                // Ignore if the check is absent or the engine handles it differently.
            }

            DB::statement('ALTER TABLE votes ADD CONSTRAINT votes_score_range CHECK (score >= 1 AND score <= 10)');
        }
    }
};
