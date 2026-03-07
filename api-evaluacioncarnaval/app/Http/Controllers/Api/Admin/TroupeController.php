<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\TroupeStoreRequest;
use App\Http\Requests\Admin\TroupeUpdateRequest;
use App\Models\Category;
use App\Models\Troupe;
use Illuminate\Database\QueryException;

class TroupeController extends Controller
{
    public function index()
    {
        return Troupe::query()
            ->with('category:id,name,is_closed', 'province:id,name')
            ->orderBy('category_id')
            ->orderBy('parade_number')
            ->get();
    }

    public function store(TroupeStoreRequest $request)
    {
        $data = $request->validated();

        $category = Category::findOrFail($data['category_id']);
        if ($category->is_closed) {
            return response()->json(['message' => 'La categoría está cerrada, no se pueden registrar comparsas.'], 422);
        }

        try {
            $troupe = Troupe::create($data);
            return response()->json($troupe->load('category:id,name', 'province:id,name'), 201);
        } catch (QueryException $e) {
            // unique (category_id, parade_number)
            return response()->json(['message' => 'Número de desfile duplicado en la categoría.'], 422);
        }
    }

    public function show(Troupe $troupe)
    {
        return $troupe->load('category:id,name', 'province:id,name');
    }

    public function update(TroupeUpdateRequest $request, Troupe $troupe)
    {
        if ($troupe->category?->is_closed) {
            return response()->json(['message' => 'La categoría está cerrada, no se puede modificar la comparsa.'], 422);
        }

        $data = $request->validated();

        if (isset($data['category_id'])) {
            $cat = Category::findOrFail($data['category_id']);
            if ($cat->is_closed) {
                return response()->json(['message' => 'No puedes mover la comparsa a una categoría cerrada.'], 422);
            }
        }

        try {
            $troupe->update($data);
            return $troupe->fresh()->load('category:id,name', 'province:id,name');
        } catch (QueryException $e) {
            return response()->json(['message' => 'Número de desfile duplicado en la categoría.'], 422);
        }
    }

    public function destroy(Troupe $troupe)
    {
        if ($troupe->category?->is_closed) {
            return response()->json(['message' => 'La categoría está cerrada, no se puede eliminar la comparsa.'], 422);
        }

        $troupe->delete();
        return response()->json(['message' => 'OK']);
    }
}
