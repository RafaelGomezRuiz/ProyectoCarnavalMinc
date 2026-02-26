<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class JudgeAssignCategoriesRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'category_ids' => ['required','array','min:1'],
            'category_ids.*' => ['integer','exists:categories,id'],
        ];
    }
}
