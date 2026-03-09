<?php

namespace App\Http\Controllers\Api\Judge;

use App\Http\Controllers\Api\Admin\CategoryClosureController;
use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;

class PresidentReportsController extends Controller
{
    public function categories(Request $request)
    {
        if (!$this->isPresident($request)) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $rows = Category::query()
            ->orderBy('name')
            ->get(['id', 'name', 'is_closed']);

        return response()->json($rows);
    }

    public function resultsAll(Request $request, CategoryClosureController $results)
    {
        if (!$this->isPresident($request)) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        return $results->resultsAll();
    }

    public function resultsByCategory(Request $request, Category $category, CategoryClosureController $results)
    {
        if (!$this->isPresident($request)) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        return $results->results($category);
    }

    private function isPresident(Request $request): bool
    {
        return (bool) optional($request->user())->is_president;
    }
}
