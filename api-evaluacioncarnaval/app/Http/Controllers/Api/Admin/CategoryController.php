<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CategoryAssignJudgesRequest;
use App\Http\Requests\Admin\CategoryStoreRequest;
use App\Http\Requests\Admin\CategoryUpdateRequest;
use App\Models\Category;
use App\Models\JudgeAssignment;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class CategoryController extends Controller
{
    public function index()
    {
        return Category::query()
            ->with('province:id,name')
            ->orderBy('name')
            ->get();
    }

    public function store(CategoryStoreRequest $request)
    {
        $category = Category::create($request->validated());
        return response()->json($category->load('province:id,name'), 201);
    }

    public function show(Category $category)
    {
        return $category
            ->load(['province:id,name'])
            ->loadCount('troupes', 'assignments');
    }

    public function judges(Category $category)
    {
        $assignedIds = JudgeAssignment::query()
            ->where('category_id', $category->id)
            ->pluck('user_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $judges = User::query()
            ->where('role', 'judge')
            ->orderByDesc('is_president')
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role', 'is_president'])
            ->map(function (User $judge) use ($assignedIds) {
                return [
                    'id' => $judge->id,
                    'name' => $judge->name,
                    'email' => $judge->email,
                    'role' => $judge->role,
                    'is_president' => (bool) $judge->is_president,
                    'is_assigned' => in_array($judge->id, $assignedIds, true),
                ];
            })
            ->values();

        return response()->json([
            'category_id' => $category->id,
            'judge_ids' => $assignedIds,
            'judges' => $judges,
        ]);
    }

    public function assignJudges(Category $category, CategoryAssignJudgesRequest $request)
    {
        if ($category->is_closed) {
            return response()->json(['message' => 'La categoría está cerrada y no puede reasignarse.'], 422);
        }

        $judgeIds = collect($request->validated()['judge_ids'] ?? [])
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();

        if ($judgeIds->count() > 3) {
            return response()->json(['message' => 'Una categoría no puede tener más de 3 jurados.'], 422);
        }

        $validJudgeCount = User::query()
            ->whereIn('id', $judgeIds->all())
            ->where('role', 'judge')
            ->count();

        if ($validJudgeCount !== $judgeIds->count()) {
            return response()->json(['message' => 'Todos los usuarios asignados deben ser jurados.'], 422);
        }

        DB::transaction(function () use ($category, $judgeIds) {
            JudgeAssignment::query()->where('category_id', $category->id)->delete();

            foreach ($judgeIds as $judgeId) {
                JudgeAssignment::create([
                    'category_id' => $category->id,
                    'user_id' => $judgeId,
                ]);
            }
        });

        return response()->json([
            'message' => 'Jurados asignados correctamente.',
            'judge_ids' => $judgeIds->all(),
        ]);
    }

    public function update(CategoryUpdateRequest $request, Category $category)
    {
        if ($category->is_closed) {
            return response()->json(['message' => 'La categoría está cerrada y no puede modificarse.'], 422);
        }

        $category->update($request->validated());
        return $category->fresh()->load('province:id,name');
    }

    public function destroy(Category $category)
    {
        if ($category->is_closed) {
            return response()->json(['message' => 'La categoría está cerrada y no puede eliminarse.'], 422);
        }

        $category->delete();
        return response()->json(['message' => 'OK']);
    }
}
