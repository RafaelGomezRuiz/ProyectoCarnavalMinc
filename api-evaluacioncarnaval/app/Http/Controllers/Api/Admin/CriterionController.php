<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CriterionStoreRequest;
use App\Http\Requests\Admin\CriterionUpdateRequest;
use App\Models\Criterion;
use App\Models\Vote;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CriterionController extends Controller
{
    public function index(Request $request)
    {
        $categoryId = $request->query('category_id');

        $q = Criterion::query()
            ->withCount('votes')
            ->with('category:id,name');

        if ($categoryId !== null && $categoryId !== '') {
            $q->where('category_id', (int) $categoryId);
        }

        return $q->orderBy('name')
            ->get()
            ->map(function (Criterion $criterion) {
                return [
                    'id' => $criterion->id,
                    'name' => $criterion->name,
                    'category_id' => $criterion->category_id,
                    'category_name' => $criterion->category?->name,
                    'votes_count' => (int) ($criterion->votes_count ?? 0),
                    'can_delete' => true,
                ];
            });
    }

    public function store(CriterionStoreRequest $request)
    {
        $c = Criterion::create($request->validated());
        return response()->json($c, 201);
    }

    public function show(Criterion $criterion)
    {
        return $criterion;
    }

    public function update(CriterionUpdateRequest $request, Criterion $criterion)
    {
        if (Vote::query()->where('criterion_id', $criterion->id)->exists()) {
            return response()->json([
                'message' => 'No se puede mover o editar este criterio porque ya tiene votos registrados.',
            ], 422);
        }

        $criterion->update($request->validated());
        $updated = Criterion::query()
            ->withCount('votes')
            ->with('category:id,name')
            ->findOrFail($criterion->id);

        return response()->json([
            'id' => $updated->id,
            'name' => $updated->name,
            'category_id' => $updated->category_id,
            'category_name' => $updated->category?->name,
            'votes_count' => (int) ($updated->votes_count ?? 0),
            'can_delete' => true,
        ]);
    }

    public function destroy(Criterion $criterion)
    {
        DB::transaction(function () use ($criterion) {
            Vote::query()->where('criterion_id', $criterion->id)->delete();
            $criterion->delete();
        });

        return response()->json(['message' => 'OK']);
    }
}
