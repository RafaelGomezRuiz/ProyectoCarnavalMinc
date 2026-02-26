<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Criterion;
use App\Models\JudgeAssignment;
use App\Models\Troupe;
use App\Models\Vote;
use Illuminate\Support\Facades\DB;

class CategoryClosureController extends Controller
{
    public function close(Category $category)
    {
        if ($category->is_closed) {
            return response()->json(['message' => 'La categoría ya está cerrada.'], 422);
        }

        // Validar 3 jurados asignados
        $judgeCount = JudgeAssignment::where('category_id', $category->id)->count();
        if ($judgeCount !== 3) {
            return response()->json(['message' => "La categoría debe tener exactamente 3 jurados asignados. Tiene: {$judgeCount}"], 422);
        }

        $criteriaCount = Criterion::count();
        if ($criteriaCount < 1) {
            return response()->json(['message' => 'No hay criterios configurados.'], 422);
        }

        $troupeIds = Troupe::where('category_id', $category->id)->pluck('id');
        if ($troupeIds->isEmpty()) {
            return response()->json(['message' => 'No hay comparsas registradas en esta categoría.'], 422);
        }

        $judgeIds = JudgeAssignment::where('category_id', $category->id)->pluck('user_id');

        // Validar que estén completos: 3 jurados * N comparsas * N criterios
        $expectedVotes = $judgeIds->count() * $troupeIds->count() * $criteriaCount;

        $actualVotes = Vote::whereIn('judge_id', $judgeIds)
            ->whereIn('troupe_id', $troupeIds)
            ->count();

        if ($actualVotes !== $expectedVotes) {
            return response()->json([
                'message' => 'No se puede cerrar: faltan votos por completar.',
                'expected_votes' => $expectedVotes,
                'actual_votes' => $actualVotes,
            ], 422);
        }

        DB::transaction(function () use ($category) {
            $category->update([
                'is_closed' => true,
                'closed_at' => now(),
                'closed_by' => request()->user()->id,
            ]);
        });

        // Retornar ranking inmediato
        return response()->json([
            'message' => 'Categoría cerrada.',
            'ranking' => $this->ranking($category),
        ]);
    }

    public function ranking(Category $category)
    {
        return $this->_ranking($category);
    }

    private function _ranking(Category $category)
    {
        $troupeIds = Troupe::where('category_id', $category->id)->pluck('id');

        $rows = Vote::query()
            ->select([
                'troupe_id',
                DB::raw('SUM(score) as total_score'),
            ])
            ->whereIn('troupe_id', $troupeIds)
            ->groupBy('troupe_id')
            ->orderByDesc('total_score')
            ->get();

        $troupes = Troupe::whereIn('id', $rows->pluck('troupe_id'))
            ->get()
            ->keyBy('id');

        $ranking = $rows->map(function ($r, $idx) use ($troupes) {
            $t = $troupes[$r->troupe_id] ?? null;
            return [
                'position' => $idx + 1,
                'troupe_id' => $r->troupe_id,
                'troupe_name' => $t?->name,
                'parade_number' => $t?->parade_number,
                'total_score' => (int) $r->total_score,
            ];
        });

        return $ranking;
    }
}
