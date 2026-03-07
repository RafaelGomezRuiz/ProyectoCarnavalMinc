<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class CategoryStoreRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'name' => ['required','string','max:120','unique:categories,name'],
            'description' => ['nullable','string'],
            'province_id' => ['nullable','integer','exists:provinces,id'],
            'allow_vote_edit' => ['sometimes','boolean'],
        ];
    }
}
