<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CategoryStoreRequest;
use App\Http\Requests\Admin\CategoryUpdateRequest;
use App\Models\Category;

class CategoryController extends Controller
{
    public function index()
    {
        return Category::query()->orderBy('name')->get();
    }

    public function store(CategoryStoreRequest $request)
    {
        $category = Category::create($request->validated());
        return response()->json($category, 201);
    }

    public function show(Category $category)
    {
        return $category->loadCount('troupes', 'assignments');
    }

    public function update(CategoryUpdateRequest $request, Category $category)
    {
        if ($category->is_closed) {
            return response()->json(['message' => 'La categoría está cerrada y no puede modificarse.'], 422);
        }

        $category->update($request->validated());
        return $category;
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
