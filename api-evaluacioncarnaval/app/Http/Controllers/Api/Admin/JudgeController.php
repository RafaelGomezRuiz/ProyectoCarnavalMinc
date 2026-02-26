<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\JudgeAssignCategoriesRequest;
use App\Http\Requests\Admin\JudgeStoreRequest;
use App\Models\JudgeAssignment;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class JudgeController extends Controller
{
    public function index()
    {
        return User::query()
            ->where('role', 'judge')
            ->orderBy('name')
            ->get(['id','name','email','role']);
    }

    public function store(JudgeStoreRequest $request)
    {
        $data = $request->validated();

        $judge = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'role' => 'judge',
            'password' => Hash::make($data['password']),
        ]);

        return response()->json($judge->only(['id','name','email','role']), 201);
    }

    public function assignCategories(User $judge, JudgeAssignCategoriesRequest $request)
    {
        if ($judge->role !== 'judge') {
            return response()->json(['message' => 'El usuario no es jurado.'], 422);
        }

        $categoryIds = $request->validated()['category_ids'];

        // Reemplaza asignaciones (simple y claro)
        JudgeAssignment::where('user_id', $judge->id)->delete();

        foreach ($categoryIds as $catId) {
            JudgeAssignment::create([
                'user_id' => $judge->id,
                'category_id' => $catId,
            ]);
        }

        return response()->json(['message' => 'OK']);
    }
}
