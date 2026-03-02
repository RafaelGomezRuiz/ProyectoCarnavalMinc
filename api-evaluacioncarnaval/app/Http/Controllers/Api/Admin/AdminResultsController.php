<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminResultsController extends Controller
{
    /**
     * GET /api/admin/categories/{category}/results
     *
     * Query params:
     *  - allow_open=1  (si quieres ver resultados aunque no esté cerrada)
     */
    public function show(Request $request, Category $category): JsonResponse
    {
        $allowOpen = (int) $request->query('allow_open', 0) === 1;

        // Si tienes is_closed, fuerza cierre (recomendado)
        if (schemaHasColumn('categories', 'is_closed')) {
            if (!$allowOpen && !(bool) $category->is_closed) {
                return response()->json([
                    'message' => 'La categoría aún no está cerrada.',
                ], 409);
            }
        }

        // 1) Jurados asignados a la categoría
        $judges = DB::table('judges_assignments as ja')
            ->join('users as u', 'u.id', '=', 'ja.user_id')
            ->where('ja.category_id', $category->id)
            ->select('u.id as judge_id', 'u.name as judge_name', 'u.email as judge_email')
            ->orderBy('u.name')
            ->get();

        $judgeIds = $judges->pluck('judge_id')->values()->all();

        // 2) Ranking: suma de todos los votos (solo jurados asignados) por comparsa
        //    Incluye también comparsas sin votos (total = 0)
        $ranking = DB::table('troupes as t')
            ->leftJoin('votes as v', function ($join) use ($judgeIds) {
                $join->on('v.troupe_id', '=', 't.id');
                if (!empty($judgeIds)) {
                    $join->whereIn('v.judge_id', $judgeIds);
                } else {
                    // si no hay jurados asignados, evita match
                    $join->whereRaw('1=0');
                }
            })
            ->where('t.category_id', $category->id)
            ->groupBy('t.id', 't.name', 't.parade_number')
            ->selectRaw('
                t.id as troupe_id,
                t.parade_number as parade_number,
                t.name as troupe_name,
                COALESCE(SUM(v.score), 0) as total_score,
                COUNT(DISTINCT v.judge_id) as judges_total
            ')
            ->orderByDesc('total_score')
            ->orderBy('parade_number')
            ->get();

        // 3) Detalle por jurado: (juez, comparsa, criterio, score)
        //    Esto lo agrupamos en PHP para devolverlo en el formato esperado por el front.
        $raw = DB::table('votes as v')
            ->join('troupes as t', 't.id', '=', 'v.troupe_id')
            ->join('criteria as c', 'c.id', '=', 'v.criterion_id')
            ->join('users as u', 'u.id', '=', 'v.judge_id')
            ->where('t.category_id', $category->id)
            ->when(!empty($judgeIds), fn ($q) => $q->whereIn('v.judge_id', $judgeIds))
            ->select(
                'v.judge_id',
                'u.name as judge_name',
                't.id as troupe_id',
                't.name as troupe_name',
                't.parade_number',
                'c.id as criterion_id',
                'c.name as criterion_name',
                'v.score'
            )
            ->orderBy('u.name')
            ->orderBy('t.parade_number')
            ->orderBy('c.id')
            ->get();

        // Agrupar: juez -> troupe -> criterios
        $perJudgeMap = [];
        foreach ($raw as $row) {
            $jId = (int) $row->judge_id;
            $tId = (int) $row->troupe_id;

            if (!isset($perJudgeMap[$jId])) {
                $perJudgeMap[$jId] = [
                    'judge_id' => $jId,
                    'judge_name' => $row->judge_name,
                    'rows' => [],
                    '_troupes' => [],
                ];
            }

            if (!isset($perJudgeMap[$jId]['_troupes'][$tId])) {
                $perJudgeMap[$jId]['_troupes'][$tId] = [
                    'troupe_id' => $tId,
                    'troupe_name' => $row->troupe_name,
                    'parade_number' => (int) $row->parade_number,
                    'total' => 0,
                    'by_criterion' => [],
                ];
            }

            $perJudgeMap[$jId]['_troupes'][$tId]['total'] += (int) $row->score;
            $perJudgeMap[$jId]['_troupes'][$tId]['by_criterion'][] = [
                'criterion_id' => (int) $row->criterion_id,
                'criterion_name' => $row->criterion_name,
                'score' => (int) $row->score,
            ];
        }

        // Convertir a arrays ordenados
        $perJudge = [];
        foreach ($judges as $j) {
            $jId = (int) $j->judge_id;

            $bucket = $perJudgeMap[$jId] ?? [
                'judge_id' => $jId,
                'judge_name' => $j->judge_name,
                'rows' => [],
                '_troupes' => [],
            ];

            $rows = array_values($bucket['_troupes']);
            usort($rows, fn ($a, $b) => ($a['parade_number'] <=> $b['parade_number']));

            // quitar campo interno
            unset($bucket['_troupes']);
            $bucket['rows'] = $rows;

            $perJudge[] = $bucket;
        }

        return response()->json([
            'category' => [
                'id' => $category->id,
                'name' => $category->name,
                'is_closed' => schemaHasColumn('categories', 'is_closed') ? (bool) $category->is_closed : null,
            ],
            'judges' => $judges,
            'ranking' => $ranking,
            'per_judge' => $perJudge,
        ]);
    }
}

/**
 * Helper rápido para no romper si aún no tienes is_closed.
 * Puedes moverlo a un helper global/trait si prefieres.
 */
function schemaHasColumn(string $table, string $column): bool
{
    try {
        return \Illuminate\Support\Facades\Schema::hasColumn($table, $column);
    } catch (\Throwable $e) {
        return false;
    }
}
