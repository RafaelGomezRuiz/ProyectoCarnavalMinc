<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CriterionStoreRequest;
use App\Http\Requests\Admin\CriterionUpdateRequest;
use App\Models\Criterion;

class CriterionController extends Controller
{
    public function index()
    {
        return Criterion::query()->orderBy('name')->get();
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
        $criterion->update($request->validated());
        return $criterion;
    }

    public function destroy(Criterion $criterion)
    {
        $criterion->delete();
        return response()->json(['message' => 'OK']);
    }
}
