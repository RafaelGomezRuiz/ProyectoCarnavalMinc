<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CategoryUpdateRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        $id = $this->route('category')?->id ?? $this->route('category');

        return [
            'name' => ['sometimes','string','max:120', Rule::unique('categories','name')->ignore($id)],
            'description' => ['nullable','string'],
            'province_id' => ['nullable','integer','exists:provinces,id'],
            'allow_vote_edit' => ['sometimes','boolean'],
        ];
    }
}
