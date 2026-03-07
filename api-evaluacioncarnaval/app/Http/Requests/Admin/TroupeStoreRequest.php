<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class TroupeStoreRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'name' => ['required','string','max:160'],
            'representative' => ['nullable','string','max:160'],
            'category_id' => ['required','integer','exists:categories,id'],
            'province_id' => ['nullable','integer','exists:provinces,id'],
            'parade_number' => ['required','integer','min:1'],
        ];
    }
}
