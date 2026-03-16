<?php

namespace App\Http\Controllers\Api\Judge;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\PresidentTieBreak;
use App\Models\Troupe;
use App\Models\Vote;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class PresidentTieBreakController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        if (!$this->canManageTieBreaks($user)) {
            return response()->json(['message' => 'No autorizado para gestionar desempates.'], 403);
        }

        $openCategories = $this->getOpenCategories();
        if ($openCategories->isNotEmpty()) {
            return response()->json([
                'enabled' => false,
                'message' => 'El desempate se habilita cuando se cierren todas las categorías.',
                'open_categories' => $openCategories,
                'category_ties' => [],
                'global_ties' => [],
            ]);
        }

        $closedCategories = Category::query()
            ->where('is_closed', true)
            ->orderBy('name')
            ->get(['id', 'name']);

        $categoryTieGroups = [];
        foreach ($closedCategories as $category) {
            $groups = $this->buildCategoryTieGroups((int) $category->id, (int) $user->id);
            if (!empty($groups)) {
                $categoryTieGroups[] = [
                    'category_id' => (int) $category->id,
                    'category_name' => $category->name,
                    'ties' => array_values($groups),
                ];
            }
        }

        $globalTies = $this->buildGlobalTieGroups((int) $user->id);

        return response()->json([
            'enabled' => true,
            'category_ties' => $categoryTieGroups,
            'global_ties' => array_values($globalTies),
        ]);
    }

    public function resolve(Request $request)
    {
        $user = $request->user();
        if (!$this->canManageTieBreaks($user)) {
            return response()->json(['message' => 'No autorizado para gestionar desempates.'], 403);
        }

        if ($this->getOpenCategories()->isNotEmpty()) {
            return response()->json([
                'message' => 'Debe cerrarse todas las categorías antes de resolver empates.',
            ], 422);
        }

        $data = $request->validate([
            'scope' => ['required', 'in:category,global'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'score' => ['required', 'integer'],
            'winner_troupe_id' => ['required', 'integer', 'exists:troupes,id'],
        ]);

        if ($data['scope'] === 'category' && empty($data['category_id'])) {
            return response()->json(['message' => 'category_id es requerido para desempate por categoria.'], 422);
        }

        if ($data['scope'] === 'global') {
            $data['category_id'] = null;
        }

        $validWinner = $this->isWinnerValid(
            $data['scope'],
            $data['category_id'] ?? null,
            (int) $data['score'],
            (int) $data['winner_troupe_id'],
            (int) $user->id
        );

        if (!$validWinner) {
            return response()->json(['message' => 'La comparsa seleccionada no pertenece al empate indicado.'], 422);
        }

        $tieBreak = PresidentTieBreak::query()->updateOrCreate(
            [
                'scope' => $data['scope'],
                'category_id' => $data['category_id'] ?? null,
                'score' => (int) $data['score'],
            ],
            [
                'winner_troupe_id' => (int) $data['winner_troupe_id'],
                'resolved_by' => (int) $user->id,
            ]
        );

        return response()->json([
            'message' => 'Desempate guardado.',
            'tie_break' => $tieBreak,
        ]);
    }

    private function buildCategoryTieGroups(int $categoryId, int $presidentId): array
    {
        $rows = Vote::query()
            ->select([
                'votes.troupe_id',
                'troupes.name as troupe_name',
                'troupes.parade_number',
                DB::raw('SUM(votes.score) as total_score'),
            ])
            ->join('users', 'users.id', '=', 'votes.judge_id')
            ->join('troupes', 'troupes.id', '=', 'votes.troupe_id')
            ->where('troupes.category_id', $categoryId)
            ->where('users.is_president', false)
            ->groupBy('votes.troupe_id', 'troupes.name', 'troupes.parade_number')
            ->orderByDesc('total_score')
            ->get();

        return $this->groupTies($rows, 'category', $categoryId, $presidentId);
    }

    private function buildGlobalTieGroups(int $presidentId): array
    {
        $rows = Vote::query()
            ->select([
                'votes.troupe_id',
                'troupes.name as troupe_name',
                'troupes.parade_number',
                'troupes.category_id',
                'categories.name as category_name',
                DB::raw('SUM(votes.score) as total_score'),
            ])
            ->join('users', 'users.id', '=', 'votes.judge_id')
            ->join('troupes', 'troupes.id', '=', 'votes.troupe_id')
            ->join('categories', 'categories.id', '=', 'troupes.category_id')
            ->where('categories.is_closed', true)
            ->where('users.is_president', false)
            ->groupBy('votes.troupe_id', 'troupes.name', 'troupes.parade_number', 'troupes.category_id', 'categories.name')
            ->orderByDesc('total_score')
            ->get();

        return $this->groupTies($rows, 'global', null, $presidentId);
    }

    private function groupTies(Collection $rows, string $scope, ?int $categoryId, int $presidentId): array
    {
        $byScore = $rows->groupBy(fn ($r) => (int) $r->total_score);
        $result = [];

        foreach ($byScore as $score => $group) {
            if ($group->count() < 2) {
                continue;
            }

            $saved = PresidentTieBreak::query()
                ->where('scope', $scope)
                ->where('score', (int) $score)
                ->when($categoryId !== null, fn ($q) => $q->where('category_id', $categoryId), fn ($q) => $q->whereNull('category_id'))
                ->first();

            $troupes = $group->map(function ($r) use ($presidentId, $categoryId) {
                $presidentTotal = (int) Vote::query()
                    ->where('judge_id', $presidentId)
                    ->where('troupe_id', (int) $r->troupe_id)
                    ->sum('score');

                return [
                    'troupe_id' => (int) $r->troupe_id,
                    'troupe_name' => $r->troupe_name,
                    'parade_number' => $r->parade_number,
                    'category_id' => isset($r->category_id) ? (int) $r->category_id : $categoryId,
                    'category_name' => $r->category_name ?? null,
                    'total_score' => (int) $r->total_score,
                    'president_total' => $presidentTotal,
                ];
            })->values();

            $result[] = [
                'scope' => $scope,
                'category_id' => $categoryId,
                'score' => (int) $score,
                'winner_troupe_id' => $saved ? (int) $saved->winner_troupe_id : null,
                'troupes' => $troupes,
            ];
        }

        usort($result, fn ($a, $b) => $b['score'] <=> $a['score']);

        return $result;
    }

    private function isWinnerValid(string $scope, ?int $categoryId, int $score, int $winnerTroupeId, int $presidentId): bool
    {
        $ties = $scope === 'category'
            ? $this->buildCategoryTieGroups((int) $categoryId, $presidentId)
            : $this->buildGlobalTieGroups($presidentId);

        foreach ($ties as $tie) {
            if ((int) $tie['score'] !== $score) {
                continue;
            }

            return collect($tie['troupes'])->contains(fn ($t) => (int) $t['troupe_id'] === $winnerTroupeId);
        }

        return false;
    }

    private function getOpenCategories(): Collection
    {
        return Category::query()
            ->where('is_closed', false)
            ->orderBy('name')
            ->get(['id', 'name']);
    }

    private function canManageTieBreaks($user): bool
    {
        if (!$user) {
            return false;
        }

        return (bool) $user->is_president || in_array($user->role, ['admin', 'supervisor'], true);
    }
}
