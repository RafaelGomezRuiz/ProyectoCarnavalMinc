<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class CategoryAssignJudgesRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'judge_ids' => ['required', 'array', 'max:3'],
            'judge_ids.*' => ['integer', 'exists:users,id'],
        ];
    }
}
