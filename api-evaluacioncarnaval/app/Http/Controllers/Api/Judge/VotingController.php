<?php

namespace App\Http\Controllers\Api\Judge;

use App\Http\Controllers\Controller;
use App\Http\Requests\Judge\SubmitTroupeVotesRequest;
use App\Models\Category;
use App\Models\Criterion;
use App\Models\JudgeAssignment;
use App\Models\Troupe;
use App\Models\Vote;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class VotingController extends Controller
{
    public function myCategories()
    {
        $user = request()->user();

        $categoryIds = JudgeAssignment::where('user_id', $user->id)->pluck('category_id');

        return Category::whereIn('id', $categoryIds)
            ->orderBy('name')
            ->get(['id','name','province_id','is_closed','allow_vote_edit']);
    }

    public function troupesByCategory(Category $category)
    {
        $user = request()->user();

        $assigned = JudgeAssignment::where('user_id', $user->id)
            ->where('category_id', $category->id)
            ->exists();

        if (!$assigned) {
            return response()->json(['message' => 'No estás asignado a esta categoría.'], 403);
        }

        return Troupe::query()
            ->with('province:id,name')
            ->where('category_id', $category->id)
            ->orderBy('parade_number')
            ->get(['id','name','parade_number','representative','category_id','province_id']);
    }

    public function criteria()
    {
        $categoryId = (int) request()->query('category_id', 0);

        if ($categoryId > 0) {
            $categoryCriteria = Criterion::query()
                ->where('category_id', $categoryId)
                ->orderBy('name')
                ->get(['id', 'name']);

            if ($categoryCriteria->isNotEmpty()) {
                return $categoryCriteria;
            }
        }

        // Compatibilidad temporal: si aún hay criterios globales (sin category_id), usarlos.
        return Criterion::query()
            ->whereNull('category_id')
            ->orderBy('name')
            ->get(['id','name']);
    }

    public function submit(SubmitTroupeVotesRequest $request)
    {
        $user = $request->user();
        $data = $request->validated();

        $troupe = Troupe::with('category')->findOrFail($data['troupe_id']);
        $category = $troupe->category;

        // 1) Categoría cerrada => inmutable
        if ($category->is_closed) {
            return response()->json(['message' => 'Categoría cerrada: no se aceptan votos.'], 422);
        }

        // 2) Jurado asignado a esa categoría
        $assigned = JudgeAssignment::where('user_id', $user->id)
            ->where('category_id', $category->id)
            ->exists();

        if (!$assigned) {
            return response()->json(['message' => 'No estás asignado a la categoría de esta comparsa.'], 403);
        }

        // 3) Validar criterios de la categoría (o fallback global legacy)
        $criteriaIds = Criterion::query()
            ->where('category_id', $category->id)
            ->pluck('id')
            ->all();

        if (empty($criteriaIds)) {
            $criteriaIds = Criterion::query()
                ->whereNull('category_id')
                ->pluck('id')
                ->all();
        }

        if (empty($criteriaIds)) {
            return response()->json([
                'message' => 'La categoría no tiene criterios configurados.',
            ], 422);
        }

        $sentCriterionIds = array_map('intval', array_keys($data['scores']));

        sort($criteriaIds);
        $sortedSent = $sentCriterionIds; sort($sortedSent);

        if ($sortedSent !== $criteriaIds) {
            return response()->json([
                'message' => 'Debes calificar todos los criterios antes de enviar.',
                'required_criteria_ids' => $criteriaIds,
                'sent_criteria_ids' => $sentCriterionIds,
            ], 422);
        }

        // 4) Guardar atómico (si ya existían votos, se sustituyen mientras la categoría siga abierta)
        try {
            DB::transaction(function () use ($user, $troupe, $data) {
                Vote::where('judge_id', $user->id)
                    ->where('troupe_id', $troupe->id)
                    ->delete();

                foreach ($data['scores'] as $criterionId => $score) {
                    Vote::create([
                        'judge_id' => $user->id,
                        'troupe_id' => $troupe->id,
                        'criterion_id' => (int) $criterionId,
                        'score' => (int) $score,
                    ]);
                }
            });
        } catch (QueryException $e) {
            // Por si cae unique constraint
            return response()->json(['message' => 'Voto duplicado detectado.'], 422);
        }

        $total = array_sum(array_map('intval', array_values($data['scores'])));

        return response()->json([
            'message' => 'Votos guardados.',
            'troupe_id' => $troupe->id,
            'total_partial' => $total,
        ], 201);
    }

    public function myHistory(Category $category)
    {
        $user = request()->user();

        $assigned = JudgeAssignment::where('user_id', $user->id)
            ->where('category_id', $category->id)
            ->exists();

        if (!$assigned) {
            return response()->json(['message' => 'No estás asignado a esta categoría.'], 403);
        }

        $troupeIds = Troupe::where('category_id', $category->id)->pluck('id');

        $votedTroupeIds = Vote::query()
            ->where('judge_id', $user->id)
            ->whereIn('troupe_id', $troupeIds)
            ->distinct()
            ->pluck('troupe_id');

        $historyRows = Vote::query()
            ->select([
                'votes.troupe_id',
                'troupes.name as troupe_name',
                'troupes.parade_number',
                DB::raw('SUM(votes.score) as total_score'),
                DB::raw('MAX(votes.updated_at) as updated_at'),
            ])
            ->join('troupes', 'troupes.id', '=', 'votes.troupe_id')
            ->where('votes.judge_id', $user->id)
            ->whereIn('votes.troupe_id', $troupeIds)
            ->groupBy('votes.troupe_id', 'troupes.name', 'troupes.parade_number')
            ->orderByDesc('updated_at')
            ->get();

        $criteriaRows = Vote::query()
            ->select([
                'votes.troupe_id',
                'votes.criterion_id',
                'criteria.name as criterion_name',
                'votes.score',
            ])
            ->join('criteria', 'criteria.id', '=', 'votes.criterion_id')
            ->where('votes.judge_id', $user->id)
            ->whereIn('votes.troupe_id', $troupeIds)
            ->orderBy('criteria.name')
            ->get()
            ->groupBy('troupe_id');

        $history = $historyRows->map(function ($row) use ($criteriaRows) {
            $criteria = ($criteriaRows[$row->troupe_id] ?? collect())
                ->map(fn ($c) => [
                    'criterion_id' => (int) $c->criterion_id,
                    'criterion_name' => $c->criterion_name,
                    'score' => (int) $c->score,
                ])
                ->values();

            return [
                'troupe_id' => (int) $row->troupe_id,
                'troupe_name' => $row->troupe_name,
                'parade_number' => (int) $row->parade_number,
                'total_score' => (int) $row->total_score,
                'updated_at' => $row->updated_at,
                'criteria' => $criteria,
            ];
        })->values();

        return response()->json([
            'voted_troupe_ids' => $votedTroupeIds,
            'history' => $history,
        ]);
    }

    public function myVote(Troupe $troupe)
    {
        $user = request()->user();
        $categoryId = (int) $troupe->category_id;

        $assigned = JudgeAssignment::where('user_id', $user->id)
            ->where('category_id', $categoryId)
            ->exists();

        if (!$assigned) {
            return response()->json(['message' => 'No estás asignado a la categoría de esta comparsa.'], 403);
        }

        $votes = Vote::query()
            ->select(['criterion_id', 'score', 'updated_at'])
            ->where('judge_id', $user->id)
            ->where('troupe_id', $troupe->id)
            ->get();

        if ($votes->isEmpty()) {
            return response()->json([
                'has_vote' => false,
                'troupe_id' => (int) $troupe->id,
                'scores' => (object) [],
            ]);
        }

        $scores = [];
        foreach ($votes as $vote) {
            $scores[(int) $vote->criterion_id] = (int) $vote->score;
        }

        return response()->json([
            'has_vote' => true,
            'troupe_id' => (int) $troupe->id,
            'scores' => $scores,
            'updated_at' => (string) $votes->max('updated_at'),
            'total_score' => (int) $votes->sum('score'),
        ]);
    }

    public function presidentVotingProgress(Request $request)
    {
        $user = $request->user();
        if (!$user?->is_president) {
            return response()->json(['message' => 'Solo presidencia puede ver este historial global.'], 403);
        }

        $categories = Category::query()
            ->orderBy('name')
            ->get(['id', 'name', 'is_closed']);

        $payload = $categories->map(function (Category $category) {
            $troupes = Troupe::query()
                ->where('category_id', $category->id)
                ->orderBy('parade_number')
                ->get(['id', 'name', 'parade_number']);

            $judges = JudgeAssignment::query()
                ->select([
                    'users.id',
                    'users.name',
                    'users.email',
                    'users.is_president',
                ])
                ->join('users', 'users.id', '=', 'judge_assignments.user_id')
                ->where('judge_assignments.category_id', $category->id)
                ->orderByDesc('users.is_president')
                ->orderBy('users.name')
                ->get();

            $troupeIds = $troupes->pluck('id');
            $judgeIds = $judges->pluck('id');

            $pairs = Vote::query()
                ->select(['judge_id', 'troupe_id'])
                ->whereIn('judge_id', $judgeIds)
                ->whereIn('troupe_id', $troupeIds)
                ->distinct()
                ->get();

            $pairSet = [];
            foreach ($pairs as $p) {
                $pairSet[(int) $p->judge_id . '-' . (int) $p->troupe_id] = true;
            }

            $troupeStatus = $troupes->map(function ($troupe) use ($judges, $pairSet) {
                $votedJudgeIds = [];
                $missingJudgeIds = [];
                foreach ($judges as $judge) {
                    $key = (int) $judge->id . '-' . (int) $troupe->id;
                    if (isset($pairSet[$key])) {
                        $votedJudgeIds[] = (int) $judge->id;
                    } else {
                        $missingJudgeIds[] = (int) $judge->id;
                    }
                }

                return [
                    'troupe_id' => (int) $troupe->id,
                    'troupe_name' => $troupe->name,
                    'parade_number' => (int) $troupe->parade_number,
                    'voted_judge_ids' => $votedJudgeIds,
                    'missing_judge_ids' => $missingJudgeIds,
                ];
            })->values();

            $judgeProgress = $judges->map(function ($judge) use ($troupeIds, $pairSet) {
                $votedCount = 0;
                foreach ($troupeIds as $troupeId) {
                    $key = (int) $judge->id . '-' . (int) $troupeId;
                    if (isset($pairSet[$key])) {
                        $votedCount++;
                    }
                }

                $assignedCount = $troupeIds->count();
                return [
                    'judge_id' => (int) $judge->id,
                    'judge_name' => $judge->name,
                    'judge_email' => $judge->email,
                    'is_president' => (bool) $judge->is_president,
                    'assigned_troupes' => $assignedCount,
                    'voted_troupes' => $votedCount,
                    'pending_troupes' => max(0, $assignedCount - $votedCount),
                ];
            })->values();

            $expected = $troupeIds->count() * $judgeIds->count();
            $actual = count($pairSet);

            return [
                'category_id' => (int) $category->id,
                'category_name' => $category->name,
                'is_closed' => (bool) $category->is_closed,
                'expected_pairs' => $expected,
                'actual_pairs' => $actual,
                'pending_pairs' => max(0, $expected - $actual),
                'judges' => $judgeProgress,
                'troupes' => $troupeStatus,
            ];
        })->values();

        return response()->json([
            'categories' => $payload,
        ]);
    }
}
