<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Criterion;
use App\Models\JudgeAssignment;
use App\Models\PresidentTieBreak;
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

        $validationError = $this->validateClosureRequirements($category);
        if ($validationError !== null) {
            return response()->json($validationError, 422);
        }

        DB::transaction(function () use ($category) {
            $this->fillMissingVotesWithZero($category);
            $this->markAsClosed($category, (int) request()->user()->id);
        });

        // Retornar ranking inmediato
        return response()->json([
            'message' => 'Categoría cerrada.',
            'ranking' => $this->ranking($category),
        ]);
    }

    public function closeAll()
    {
        $openCategories = Category::query()
            ->where('is_closed', false)
            ->orderBy('name')
            ->get(['id', 'name', 'is_closed']);

        if ($openCategories->isEmpty()) {
            return response()->json([
                'message' => 'No hay categorías abiertas para cerrar.',
                'closed_categories' => [],
            ]);
        }

        $errors = [];
        foreach ($openCategories as $category) {
            $validationError = $this->validateClosureRequirements($category);
            if ($validationError !== null) {
                $errors[] = [
                    'category_id' => (int) $category->id,
                    'category_name' => $category->name,
                    ...$validationError,
                ];
            }
        }

        if (!empty($errors)) {
            return response()->json([
                'message' => 'No se pudieron cerrar todas las categorías. Revise los pendientes.',
                'errors' => $errors,
            ], 422);
        }

        DB::transaction(function () use ($openCategories) {
            $userId = (int) request()->user()->id;
            foreach ($openCategories as $category) {
                $this->fillMissingVotesWithZero($category);
                $this->markAsClosed($category, $userId);
            }
        });

        return response()->json([
            'message' => 'Todas las categorías abiertas fueron cerradas.',
            'closed_categories' => $openCategories
                ->map(fn (Category $c) => ['id' => (int) $c->id, 'name' => $c->name])
                ->values(),
        ]);
    }

    public function openAll()
    {
        $closedCategories = Category::query()
            ->where('is_closed', true)
            ->orderBy('name')
            ->get(['id', 'name']);

        if ($closedCategories->isEmpty()) {
            return response()->json([
                'message' => 'No hay categorías cerradas para abrir.',
                'opened_categories' => [],
            ]);
        }

        DB::transaction(function () use ($closedCategories) {
            foreach ($closedCategories as $category) {
                $category->update([
                    'is_closed' => false,
                    'closed_at' => null,
                    'closed_by' => null,
                ]);
            }
        });

        return response()->json([
            'message' => 'Todas las categorías cerradas fueron abiertas.',
            'opened_categories' => $closedCategories
                ->map(fn (Category $c) => ['id' => (int) $c->id, 'name' => $c->name])
                ->values(),
        ]);
    }

    public function ranking(Category $category)
    {
        return $this->_ranking($category);
    }

    public function results(Category $category)
    {
        return response()->json($this->buildResultsPayload($category, $this->resultsFilters()));
    }

    public function resultsAll()
    {
        return response()->json($this->buildResultsPayload(null, $this->resultsFilters()));
    }

    private function validateClosureRequirements(Category $category): ?array
    {
        $regularJudgeCount = JudgeAssignment::query()
            ->join('users', 'users.id', '=', 'judge_assignments.user_id')
            ->where('judge_assignments.category_id', $category->id)
            ->where('users.role', 'judge')
            ->where('users.is_president', false)
            ->count();

        if ($regularJudgeCount !== 3) {
            return ['message' => "La categoría debe tener exactamente 3 jurados regulares asignados. Tiene: {$regularJudgeCount}"];
        }

        $criteriaCount = Criterion::where('category_id', $category->id)->count();
        if ($criteriaCount < 1) {
            $criteriaCount = Criterion::whereNull('category_id')->count();
        }
        if ($criteriaCount < 1) {
            return ['message' => 'No hay criterios configurados.'];
        }

        $troupeIds = Troupe::where('category_id', $category->id)->pluck('id');
        if ($troupeIds->isEmpty()) {
            return ['message' => 'No hay comparsas registradas en esta categoría.'];
        }

        $judgeIds = JudgeAssignment::query()
            ->join('users', 'users.id', '=', 'judge_assignments.user_id')
            ->where('judge_assignments.category_id', $category->id)
            ->where('users.role', 'judge')
            ->where('users.is_president', false)
            ->pluck('judge_assignments.user_id');

        if ($judgeIds->isEmpty()) {
            return ['message' => 'No hay jurados regulares asignados para validar el cierre.'];
        }

        return null;
    }

    private function markAsClosed(Category $category, int $userId): void
    {
        $category->update([
            'is_closed' => true,
            'closed_at' => now(),
            'closed_by' => $userId,
        ]);
    }

    private function fillMissingVotesWithZero(Category $category): void
    {
        $judgeIds = JudgeAssignment::query()
            ->join('users', 'users.id', '=', 'judge_assignments.user_id')
            ->where('judge_assignments.category_id', $category->id)
            ->where('users.role', 'judge')
            ->where('users.is_president', false)
            ->pluck('judge_assignments.user_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $troupeIds = Troupe::query()
            ->where('category_id', $category->id)
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $criterionIds = $this->getCategoryCriterionIds($category);

        if (empty($judgeIds) || empty($troupeIds) || empty($criterionIds)) {
            return;
        }

        $existingVotes = Vote::query()
            ->whereIn('judge_id', $judgeIds)
            ->whereIn('troupe_id', $troupeIds)
            ->whereIn('criterion_id', $criterionIds)
            ->get(['judge_id', 'troupe_id', 'criterion_id'])
            ->mapWithKeys(fn ($vote) => [sprintf('%d:%d:%d', $vote->judge_id, $vote->troupe_id, $vote->criterion_id) => true])
            ->all();

        $missingVotes = [];
        $timestamp = now();

        foreach ($judgeIds as $judgeId) {
            foreach ($troupeIds as $troupeId) {
                foreach ($criterionIds as $criterionId) {
                    $key = sprintf('%d:%d:%d', $judgeId, $troupeId, $criterionId);
                    if (isset($existingVotes[$key])) {
                        continue;
                    }

                    $missingVotes[] = [
                        'judge_id' => $judgeId,
                        'troupe_id' => $troupeId,
                        'criterion_id' => $criterionId,
                        'score' => 0,
                        'created_at' => $timestamp,
                        'updated_at' => $timestamp,
                    ];
                }
            }
        }

        if (!empty($missingVotes)) {
            Vote::query()->insert($missingVotes);
        }
    }

    private function getCategoryCriterionIds(Category $category): array
    {
        $criterionIds = Criterion::query()
            ->where('category_id', $category->id)
            ->pluck('id');

        if ($criterionIds->isEmpty()) {
            $criterionIds = Criterion::query()
                ->whereNull('category_id')
                ->pluck('id');
        }

        return $criterionIds
            ->map(fn ($id) => (int) $id)
            ->all();
    }

    private function _ranking(Category $category)
    {
        $rows = Vote::query()
            ->select([
                'troupe_id',
                'troupes.name as troupe_name',
                'troupes.parade_number',
                DB::raw('SUM(score) as total_score'),
            ])
            ->join('users', 'users.id', '=', 'votes.judge_id')
            ->join('troupes', 'troupes.id', '=', 'votes.troupe_id')
            ->where('troupes.category_id', $category->id)
            ->where('users.is_president', false)
            ->groupBy('troupe_id', 'troupes.name', 'troupes.parade_number')
            ->get()
            ->map(fn ($r) => [
                'troupe_id' => (int) $r->troupe_id,
                'troupe_name' => $r->troupe_name,
                'parade_number' => $r->parade_number,
                'total_score' => (int) $r->total_score,
            ])
            ->values()
            ->all();

        $ordered = $this->applyTieBreakOrder($rows, 'category', $category->id);

        $ranking = collect($ordered)->values()->map(function ($r, $idx) {
            return [
                'position' => $idx + 1,
                'troupe_id' => $r->troupe_id,
                'troupe_name' => $r['troupe_name'],
                'parade_number' => $r['parade_number'],
                'total_score' => $r['total_score'],
            ];
        });

        return $ranking;
    }

    private function applyTieBreakOrder(array $rows, string $scope, ?int $categoryId): array
    {
        $winnerMap = PresidentTieBreak::query()
            ->where('scope', $scope)
            ->when($categoryId !== null, fn ($q) => $q->where('category_id', $categoryId), fn ($q) => $q->whereNull('category_id'))
            ->get(['score', 'winner_troupe_id'])
            ->mapWithKeys(fn ($x) => [(int) $x->score => (int) $x->winner_troupe_id])
            ->all();

        usort($rows, function (array $a, array $b) use ($winnerMap) {
            $scoreDiff = (int) $b['total_score'] <=> (int) $a['total_score'];
            if ($scoreDiff !== 0) {
                return $scoreDiff;
            }

            $score = (int) $a['total_score'];
            $winnerId = $winnerMap[$score] ?? null;
            if ($winnerId !== null) {
                $aIsWinner = (int) $a['troupe_id'] === $winnerId;
                $bIsWinner = (int) $b['troupe_id'] === $winnerId;
                if ($aIsWinner !== $bIsWinner) {
                    return $aIsWinner ? -1 : 1;
                }
            }

            return strcmp((string) $a['troupe_name'], (string) $b['troupe_name']);
        });

        return $rows;
    }

    private function buildResultsPayload(?Category $category = null, array $filters = []): array
    {
        $order = $filters['order'] ?? 'desc';
        $top = $filters['top'] ?? null;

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
            ->join('users', 'users.id', '=', 'votes.judge_id')
            ->join('troupes', 'troupes.id', '=', 'votes.troupe_id')
            ->leftJoin('categories', 'categories.id', '=', 'troupes.category_id')
            ->whereIn('votes.troupe_id', $troupeIds)
            ->where('users.is_president', false)
            ->groupBy('votes.troupe_id', 'troupes.name', 'troupes.parade_number', 'troupes.category_id', 'categories.name')
            ->get()
            ->values()
            ->map(fn ($r) => [
                'troupe_id' => (int) $r->troupe_id,
                'troupe_name' => $r->troupe_name,
                'parade_number' => $r->parade_number,
                'category_id' => (int) $r->category_id,
                'category_name' => $r->category_name,
                'total_score' => (int) $r->total_score,
                'judges_total' => (int) $r->judges_total,
            ])
            ->all();

        $rankingRows = $this->applyTieBreakOrder($ranking, $category ? 'category' : 'global', $category?->id);
        if ($order === 'asc') {
            $rankingRows = array_reverse($rankingRows);
        }
        if ($top !== null) {
            $rankingRows = array_slice($rankingRows, 0, $top);
        }

        $ranking = collect($rankingRows)->values()->map(function (array $r, int $idx) {
            return [
                'position' => $idx + 1,
                ...$r,
            ];
        });

        $selectedTroupeIds = $ranking
            ->pluck('troupe_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        if (empty($selectedTroupeIds)) {
            return [
                'category' => $category
                    ? $category->only(['id', 'name', 'is_closed', 'allow_vote_edit'])
                    : ['id' => 0, 'name' => 'Todas las categorías', 'is_closed' => null, 'allow_vote_edit' => null],
                'filters' => [
                    'order' => $order,
                    'top' => $top,
                ],
                'ranking' => [],
                'per_judge' => [],
            ];
        }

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
            ->whereIn('votes.troupe_id', $selectedTroupeIds)
            ->where('users.is_president', false)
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
            'filters' => [
                'order' => $order,
                'top' => $top,
            ],
            'ranking' => $ranking,
            'per_judge' => $perJudge,
        ];
    }

    private function resultsFilters(): array
    {
        $requestedOrder = strtolower((string) request()->query('order', 'desc'));
        $order = in_array($requestedOrder, ['asc', 'desc'], true) ? $requestedOrder : 'desc';

        $top = request()->integer('top');
        if ($top <= 0) {
            $top = null;
        }

        return [
            'order' => $order,
            'top' => $top,
        ];
    }
}
