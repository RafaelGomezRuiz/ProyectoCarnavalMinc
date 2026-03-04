<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CriterionStoreRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'name' => [
                'required','string','max:120',
                Rule::unique('criteria', 'name')->where(fn ($q) => $q->where('category_id', $this->input('category_id'))),
            ],
        ];
    }
}
