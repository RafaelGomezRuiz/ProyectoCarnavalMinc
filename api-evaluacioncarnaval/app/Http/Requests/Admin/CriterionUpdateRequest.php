<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CriterionUpdateRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        $id = $this->route('criterion')?->id ?? $this->route('criterion');

        return [
            'name' => ['required','string','max:120', Rule::unique('criteria','name')->ignore($id)],
        ];
    }
}
