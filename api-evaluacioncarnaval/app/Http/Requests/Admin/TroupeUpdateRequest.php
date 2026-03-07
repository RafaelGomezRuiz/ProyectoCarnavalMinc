<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class TroupeUpdateRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'name' => ['sometimes','string','max:160'],
            'representative' => ['nullable','string','max:160'],
            'category_id' => ['sometimes','integer','exists:categories,id'],
            'province_id' => ['nullable','integer','exists:provinces,id'],
            'parade_number' => ['sometimes','integer','min:1'],
        ];
    }
}
