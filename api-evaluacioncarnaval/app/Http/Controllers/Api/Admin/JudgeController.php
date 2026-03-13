<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\JudgeAssignCategoriesRequest;
use App\Http\Requests\Admin\JudgeStoreRequest;
use App\Http\Requests\Admin\JudgeUpdateRequest;
use App\Models\Criterion;
use App\Models\Category;
use App\Models\JudgeAssignment;
use App\Models\PresidentTieBreak;
use App\Models\Troupe;
use App\Models\User;
use App\Models\Vote;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class JudgeController extends Controller
{
    public function index()
    {
        return User::query()
            ->where('role', 'judge')
            ->orderByDesc('is_president')
            ->orderBy('name')
            ->get(['id','name','email','role','is_president']);
    }

    public function votingProgress()
    {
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

    public function store(JudgeStoreRequest $request)
    {
        $data = $request->validated();

        $judge = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'role' => 'judge',
            'password' => Hash::make($data['password']),
        ]);

        return response()->json($judge->only(['id','name','email','role']), 201);
    }

    public function update(User $judge, JudgeUpdateRequest $request)
    {
        if ($judge->role !== 'judge') {
            return response()->json(['message' => 'El usuario no es jurado.'], 422);
        }

        $data = $request->validated();

        $judge->name = $data['name'];
        $judge->email = $data['email'];
        if (!empty($data['password'])) {
            $judge->password = Hash::make($data['password']);
        }
        $judge->save();

        return response()->json($judge->only(['id','name','email','role','is_president']));
    }

    public function destroy(User $judge)
    {
        if ($judge->role !== 'judge') {
            return response()->json(['message' => 'El usuario no es jurado.'], 422);
        }

        DB::transaction(function () use ($judge) {
            Vote::query()->where('judge_id', $judge->id)->delete();
            JudgeAssignment::query()->where('user_id', $judge->id)->delete();

            if ($judge->is_president) {
                PresidentTieBreak::query()->delete();
            }

            $judge->delete();
        });

        return response()->json([
            'message' => 'Jurado eliminado correctamente.',
            'judge_id' => (int) $judge->id,
        ]);
    }

    public function setPresident(User $judge)
    {
        if ($judge->role !== 'judge') {
            return response()->json(['message' => 'El usuario no es jurado.'], 422);
        }

        DB::transaction(function () use ($judge) {
            User::query()->where('role', 'judge')->where('is_president', true)->update(['is_president' => false]);
            $judge->is_president = true;
            $judge->save();
        });

        return response()->json([
            'message' => 'Presidente de jurados actualizado.',
            'judge' => $judge->fresh()->only(['id','name','email','role','is_president']),
        ]);
    }

    public function clearPresident()
    {
        User::query()
            ->where('role', 'judge')
            ->where('is_president', true)
            ->update(['is_president' => false]);

        return response()->json([
            'message' => 'Se ha removido la presidencia del jurado.',
            'president' => null,
        ]);
    }

    public function assignCategories(User $judge, JudgeAssignCategoriesRequest $request)
    {
        if ($judge->role !== 'judge') {
            return response()->json(['message' => 'El usuario no es jurado.'], 422);
        }

        $categoryIds = collect($request->validated()['category_ids'] ?? [])
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        if (!empty($categoryIds)) {
            $occupiedCounts = JudgeAssignment::query()
                ->select('category_id', DB::raw('COUNT(*) as total'))
                ->whereIn('category_id', $categoryIds)
                ->where('user_id', '!=', $judge->id)
                ->groupBy('category_id')
                ->pluck('total', 'category_id');

            foreach ($categoryIds as $categoryId) {
                if ((int) ($occupiedCounts[$categoryId] ?? 0) >= 3) {
                    return response()->json([
                        'message' => "La categoría {$categoryId} ya tiene 3 jurados asignados.",
                    ], 422);
                }
            }
        }

        // Reemplaza asignaciones (simple y claro)
        DB::transaction(function () use ($judge, $categoryIds) {
            JudgeAssignment::where('user_id', $judge->id)->delete();

            foreach ($categoryIds as $catId) {
                JudgeAssignment::create([
                    'user_id' => $judge->id,
                    'category_id' => $catId,
                ]);
            }
        });

        return response()->json(['message' => 'OK']);
    }

    public function categories(User $judge)
    {
        if ($judge->role !== 'judge') {
            return response()->json(['message' => 'El usuario no es jurado.'], 422);
        }

        $categoryIds = JudgeAssignment::query()
            ->where('user_id', $judge->id)
            ->pluck('category_id')
            ->map(fn ($id) => (int) $id)
            ->values();

        return response()->json([
            'judge_id' => (int) $judge->id,
            'category_ids' => $categoryIds,
        ]);
    }

    public function resetVotes(User $judge)
    {
        if ($judge->role !== 'judge') {
            return response()->json(['message' => 'El usuario no es jurado.'], 422);
        }

        $deleted = Vote::query()
            ->where('judge_id', $judge->id)
            ->delete();

        return response()->json([
            'message' => 'Votos del jurado reseteados correctamente.',
            'judge_id' => $judge->id,
            'votes_reset' => (int) $deleted,
        ]);
    }

    public function resetAllVotes()
    {
        $deleted = Vote::query()->delete();

        return response()->json([
            'message' => 'Todos los votos fueron reseteados correctamente.',
            'votes_reset' => (int) $deleted,
        ]);
    }

    public function history(User $judge, Request $request)
    {
        if ($judge->role !== 'judge') {
            return response()->json(['message' => 'El usuario no es jurado.'], 422);
        }

        $categoryId = (int) $request->query('category_id', 0);

        $query = Vote::query()
            ->select([
                'votes.troupe_id',
                'troupes.name as troupe_name',
                'troupes.parade_number',
                'troupes.category_id',
                'categories.name as category_name',
                'votes.criterion_id',
                'criteria.name as criterion_name',
                'votes.score',
                'votes.updated_at',
            ])
            ->join('troupes', 'troupes.id', '=', 'votes.troupe_id')
            ->leftJoin('categories', 'categories.id', '=', 'troupes.category_id')
            ->join('criteria', 'criteria.id', '=', 'votes.criterion_id')
            ->where('votes.judge_id', $judge->id);

        if ($categoryId > 0) {
            $query->where('troupes.category_id', $categoryId);
        }

        $rows = $query
            ->orderByDesc('votes.updated_at')
            ->get();

        $history = $rows
            ->groupBy('troupe_id')
            ->map(function ($troupeVotes, $troupeId) {
                $first = $troupeVotes->first();
                return [
                    'troupe_id' => (int) $troupeId,
                    'troupe_name' => $first->troupe_name,
                    'parade_number' => (int) $first->parade_number,
                    'category_id' => (int) $first->category_id,
                    'category_name' => $first->category_name,
                    'updated_at' => (string) $troupeVotes->max('updated_at'),
                    'total_score' => (int) $troupeVotes->sum('score'),
                    'criteria' => $troupeVotes
                        ->map(fn ($v) => [
                            'criterion_id' => (int) $v->criterion_id,
                            'criterion_name' => $v->criterion_name,
                            'score' => (int) $v->score,
                        ])
                        ->values(),
                ];
            })
            ->values();

        return response()->json([
            'judge' => $judge->only(['id', 'name', 'email', 'is_president']),
            'history' => $history,
        ]);
    }

    public function overrideVotes(User $judge, Request $request)
    {
        if ($judge->role !== 'judge') {
            return response()->json(['message' => 'El usuario no es jurado.'], 422);
        }

        $data = $request->validate([
            'troupe_id' => ['required', 'integer', 'exists:troupes,id'],
            'scores' => ['required', 'array', 'min:1'],
            'scores.*' => ['integer', 'min:1', 'max:10'],
        ]);

        $troupe = Troupe::query()->findOrFail((int) $data['troupe_id']);
        $categoryId = (int) $troupe->category_id;

        $criteriaIds = Criterion::query()
            ->where('category_id', $categoryId)
            ->pluck('id')
            ->all();

        if (empty($criteriaIds)) {
            $criteriaIds = Criterion::query()
                ->whereNull('category_id')
                ->pluck('id')
                ->all();
        }

        if (empty($criteriaIds)) {
            return response()->json(['message' => 'La categoría no tiene criterios configurados.'], 422);
        }

        $sentCriterionIds = array_map('intval', array_keys($data['scores']));
        sort($criteriaIds);
        $sortedSent = $sentCriterionIds;
        sort($sortedSent);
        if ($sortedSent !== $criteriaIds) {
            return response()->json([
                'message' => 'Debes enviar puntuación para todos los criterios de la categoría.',
                'required_criteria_ids' => $criteriaIds,
                'sent_criteria_ids' => $sentCriterionIds,
            ], 422);
        }

        DB::transaction(function () use ($judge, $troupe, $data) {
            Vote::query()
                ->where('judge_id', $judge->id)
                ->where('troupe_id', $troupe->id)
                ->delete();

            foreach ($data['scores'] as $criterionId => $score) {
                Vote::create([
                    'judge_id' => (int) $judge->id,
                    'troupe_id' => (int) $troupe->id,
                    'criterion_id' => (int) $criterionId,
                    'score' => (int) $score,
                ]);
            }
        });

        return response()->json([
            'message' => 'Evaluación del jurado actualizada por administración.',
            'judge_id' => (int) $judge->id,
            'troupe_id' => (int) $troupe->id,
            'total_score' => array_sum(array_map('intval', array_values($data['scores']))),
        ]);
    }
}
