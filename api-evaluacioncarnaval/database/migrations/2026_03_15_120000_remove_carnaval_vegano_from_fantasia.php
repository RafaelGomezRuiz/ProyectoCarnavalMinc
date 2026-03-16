<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        $fantasiaId = DB::table('categories')->where('name', 'Fantasía')->value('id');
        $diablosFantasiaId = DB::table('categories')->where('name', 'Diablos de Fantasía')->value('id');

        if (!$fantasiaId || !$diablosFantasiaId) {
            return;
        }

        $wrongTroupe = DB::table('troupes')
            ->where('name', 'Carnaval Vegano')
            ->where('category_id', $fantasiaId)
            ->first();

        if (!$wrongTroupe) {
            return;
        }

        $correctTroupe = DB::table('troupes')
            ->where('name', 'Carnaval Vegano')
            ->where('category_id', $diablosFantasiaId)
            ->first();

        if ($correctTroupe) {
            $wrongVotes = DB::table('votes')
                ->where('troupe_id', $wrongTroupe->id)
                ->get(['id', 'judge_id', 'criterion_id']);

            foreach ($wrongVotes as $vote) {
                $duplicateExists = DB::table('votes')
                    ->where('troupe_id', $correctTroupe->id)
                    ->where('judge_id', $vote->judge_id)
                    ->where('criterion_id', $vote->criterion_id)
                    ->exists();

                if ($duplicateExists) {
                    DB::table('votes')->where('id', $vote->id)->delete();
                    continue;
                }

                DB::table('votes')
                    ->where('id', $vote->id)
                    ->update(['troupe_id' => $correctTroupe->id]);
            }

            DB::table('troupes')->where('id', $wrongTroupe->id)->delete();

            return;
        }

        DB::table('troupes')
            ->where('id', $wrongTroupe->id)
            ->update(['category_id' => $diablosFantasiaId]);
    }

    public function down(): void
    {
        $fantasiaId = DB::table('categories')->where('name', 'Fantasía')->value('id');
        $diablosFantasiaId = DB::table('categories')->where('name', 'Diablos de Fantasía')->value('id');

        if (!$fantasiaId || !$diablosFantasiaId) {
            return;
        }

        $existingFantasia = DB::table('troupes')
            ->where('name', 'Carnaval Vegano')
            ->where('category_id', $fantasiaId)
            ->exists();

        if ($existingFantasia) {
            return;
        }

        $diablosTroupe = DB::table('troupes')
            ->where('name', 'Carnaval Vegano')
            ->where('category_id', $diablosFantasiaId)
            ->orderBy('id')
            ->first();

        if (!$diablosTroupe) {
            return;
        }

        DB::table('troupes')->insert([
            'name' => 'Carnaval Vegano',
            'representative' => null,
            'parade_number' => 15,
            'category_id' => $fantasiaId,
            'province_id' => $diablosTroupe->province_id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
};
