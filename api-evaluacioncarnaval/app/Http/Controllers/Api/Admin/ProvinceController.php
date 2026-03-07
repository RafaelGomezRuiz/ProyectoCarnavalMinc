<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Province;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProvinceController extends Controller
{
    public function index()
    {
        return Province::query()->orderBy('name')->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120', 'unique:provinces,name'],
            'code' => ['nullable', 'string', 'max:10', 'unique:provinces,code'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $data['is_active'] = (bool) ($data['is_active'] ?? true);

        $province = Province::create($data);
        return response()->json($province, 201);
    }

    public function show(Province $province)
    {
        return $province;
    }

    public function update(Request $request, Province $province)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120', Rule::unique('provinces', 'name')->ignore($province->id)],
            'code' => ['nullable', 'string', 'max:10', Rule::unique('provinces', 'code')->ignore($province->id)],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $province->update($data);
        return $province;
    }

    public function destroy(Province $province)
    {
        $province->delete();
        return response()->json(['message' => 'OK']);
    }
}
