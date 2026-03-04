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

        $criteriaCount = Criterion::where('category_id', $category->id)->count();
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

    public function results(Category $category)
    {
        return response()->json($this->buildResultsPayload($category));
    }

    public function resultsAll()
    {
        return response()->json($this->buildResultsPayload());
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

    private function buildResultsPayload(?Category $category = null): array
    {
        $troupesQuery = Troupe::query();
        if ($category) {
            $troupesQuery->where('category_id', $category->id);
        }
        $troupeIds = $troupesQuery->pluck('id');

        if ($troupeIds->isEmpty()) {
            return [
                'category' => $category
                    ? $category->only(['id', 'name', 'is_closed', 'allow_vote_edit'])
                    : ['id' => 0, 'name' => 'Todas las categorías', 'is_closed' => null, 'allow_vote_edit' => null],
                'ranking' => [],
                'per_judge' => [],
            ];
        }

        $ranking = Vote::query()
            ->select([
                'votes.troupe_id',
                'troupes.name as troupe_name',
                'troupes.parade_number',
                'troupes.category_id',
                'categories.name as category_name',
                DB::raw('SUM(votes.score) as total_score'),
                DB::raw('COUNT(DISTINCT votes.judge_id) as judges_total'),
            ])
            ->join('troupes', 'troupes.id', '=', 'votes.troupe_id')
            ->leftJoin('categories', 'categories.id', '=', 'troupes.category_id')
            ->whereIn('votes.troupe_id', $troupeIds)
            ->groupBy('votes.troupe_id', 'troupes.name', 'troupes.parade_number', 'troupes.category_id', 'categories.name')
            ->orderByDesc('total_score')
            ->get()
            ->values()
            ->map(function ($r, $idx) {
                return [
                    'position' => $idx + 1,
                    'troupe_id' => (int) $r->troupe_id,
                    'troupe_name' => $r->troupe_name,
                    'parade_number' => $r->parade_number,
                    'category_id' => (int) $r->category_id,
                    'category_name' => $r->category_name,
                    'total_score' => (int) $r->total_score,
                    'judges_total' => (int) $r->judges_total,
                ];
            });

        $criterionMap = Criterion::query()
            ->get(['id', 'name'])
            ->keyBy('id');

        $rows = Vote::query()
            ->select([
                'votes.judge_id',
                'users.name as judge_name',
                'votes.troupe_id',
                'troupes.name as troupe_name',
                'troupes.category_id',
                'categories.name as category_name',
                'votes.criterion_id',
                'votes.score',
            ])
            ->join('users', 'users.id', '=', 'votes.judge_id')
            ->join('troupes', 'troupes.id', '=', 'votes.troupe_id')
            ->leftJoin('categories', 'categories.id', '=', 'troupes.category_id')
            ->whereIn('votes.troupe_id', $troupeIds)
            ->orderBy('users.name')
            ->orderBy('troupes.name')
            ->get();

        $perJudge = $rows
            ->groupBy('judge_id')
            ->map(function ($judgeRows, $judgeId) use ($criterionMap) {
                $first = $judgeRows->first();

                $troupeRows = $judgeRows
                    ->groupBy('troupe_id')
                    ->map(function ($troupeVotes, $troupeId) use ($criterionMap) {
                        $firstVote = $troupeVotes->first();
                        $byCriterion = $troupeVotes->map(function ($v) use ($criterionMap) {
                            return [
                                'criterion_id' => (int) $v->criterion_id,
                                'criterion_name' => $criterionMap[(int) $v->criterion_id]->name ?? ('Criterio '.$v->criterion_id),
                                'score' => (int) $v->score,
                            ];
                        })->values();

                        return [
                            'troupe_id' => (int) $troupeId,
                            'troupe_name' => $firstVote->troupe_name,
                            'category_id' => (int) $firstVote->category_id,
                            'category_name' => $firstVote->category_name,
                            'total' => (int) $troupeVotes->sum('score'),
                            'by_criterion' => $byCriterion,
                        ];
                    })
                    ->values();

                return [
                    'judge_id' => (int) $judgeId,
                    'judge_name' => $first->judge_name,
                    'rows' => $troupeRows,
                ];
            })
            ->values();

        return [
            'category' => $category
                ? $category->only(['id', 'name', 'is_closed', 'allow_vote_edit'])
                : ['id' => 0, 'name' => 'Todas las categorías', 'is_closed' => null, 'allow_vote_edit' => null],
            'ranking' => $ranking,
            'per_judge' => $perJudge,
        ];
    }
}
