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
use Illuminate\Support\Facades\DB;

class VotingController extends Controller
{
    public function myCategories()
    {
        $user = request()->user();

        $categoryIds = JudgeAssignment::where('user_id', $user->id)->pluck('category_id');

        return Category::whereIn('id', $categoryIds)
            ->orderBy('name')
            ->get(['id','name','is_closed','allow_vote_edit']);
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

        return Troupe::where('category_id', $category->id)
            ->orderBy('parade_number')
            ->get(['id','name','parade_number','representative','category_id']);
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

        // 4) No permitir re-enviar (no editar) a menos que admin lo habilite
        $alreadyVoted = Vote::where('judge_id', $user->id)
            ->where('troupe_id', $troupe->id)
            ->exists();

        if ($alreadyVoted && !$category->allow_vote_edit) {
            return response()->json(['message' => 'Ya evaluaste esta comparsa y no está habilitada la edición.'], 422);
        }

        // Guardar atómico
        try {
            DB::transaction(function () use ($user, $troupe, $data, $category) {

                if ($category->allow_vote_edit) {
                    Vote::where('judge_id', $user->id)
                        ->where('troupe_id', $troupe->id)
                        ->delete();
                }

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

        $votedTroupeIds = Vote::where('judge_id', $user->id)
            ->whereIn('troupe_id', $troupeIds)
            ->distinct()
            ->pluck('troupe_id');

        return response()->json([
            'voted_troupe_ids' => $votedTroupeIds,
        ]);
    }
}
