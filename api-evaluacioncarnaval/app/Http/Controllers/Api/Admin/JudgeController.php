<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\JudgeAssignCategoriesRequest;
use App\Http\Requests\Admin\JudgeStoreRequest;
use App\Http\Requests\Admin\JudgeUpdateRequest;
use App\Models\JudgeAssignment;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class JudgeController extends Controller
{
    public function index()
    {
        return User::query()
            ->where('role', 'judge')
            ->orderByDesc('is_president')
            ->orderBy('name')
            ->get(['id','name','email','role','is_president']);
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

    public function update(User $judge, JudgeUpdateRequest $request)
    {
        if ($judge->role !== 'judge') {
            return response()->json(['message' => 'El usuario no es jurado.'], 422);
        }

        $data = $request->validated();

        $judge->name = $data['name'];
        $judge->email = $data['email'];
        if (!empty($data['password'])) {
            $judge->password = Hash::make($data['password']);
        }
        $judge->save();

        return response()->json($judge->only(['id','name','email','role','is_president']));
    }

    public function setPresident(User $judge)
    {
        if ($judge->role !== 'judge') {
            return response()->json(['message' => 'El usuario no es jurado.'], 422);
        }

        DB::transaction(function () use ($judge) {
            User::query()->where('role', 'judge')->where('is_president', true)->update(['is_president' => false]);
            $judge->is_president = true;
            $judge->save();
        });

        return response()->json([
            'message' => 'Presidente de jurados actualizado.',
            'judge' => $judge->fresh()->only(['id','name','email','role','is_president']),
        ]);
    }

    public function clearPresident()
    {
        User::query()
            ->where('role', 'judge')
            ->where('is_president', true)
            ->update(['is_president' => false]);

        return response()->json([
            'message' => 'Se ha removido la presidencia del jurado.',
            'president' => null,
        ]);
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
