<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Criterion;
use App\Models\JudgeAssignment;
use App\Models\Troupe;
use App\Models\Vote;

class DashboardController extends Controller
{
    public function progress()
    {
        $criteriaCount = Criterion::count();

        $categories = Category::query()->orderBy('name')->get();

        $data = $categories->map(function ($cat) use ($criteriaCount) {
            $troupeCount = Troupe::where('category_id', $cat->id)->count();
            $judgeIds = JudgeAssignment::where('category_id', $cat->id)->pluck('user_id');
            $judgeCount = $judgeIds->count();

            $expectedVotes = $judgeCount * $troupeCount * $criteriaCount;

            $troupeIds = Troupe::where('category_id', $cat->id)->pluck('id');
            $actualVotes = ($judgeCount && $troupeCount && $criteriaCount)
                ? Vote::whereIn('judge_id', $judgeIds)->whereIn('troupe_id', $troupeIds)->count()
                : 0;

            $pct = $expectedVotes > 0 ? round(($actualVotes / $expectedVotes) * 100, 2) : 0;

            return [
                'category_id' => $cat->id,
                'category_name' => $cat->name,
                'is_closed' => $cat->is_closed,
                'judges_assigned' => $judgeCount,
                'troupes' => $troupeCount,
                'criteria' => $criteriaCount,
                'expected_votes' => $expectedVotes,
                'actual_votes' => $actualVotes,
                'progress_percent' => $pct,
            ];
        });

        return response()->json($data);
    }
}
