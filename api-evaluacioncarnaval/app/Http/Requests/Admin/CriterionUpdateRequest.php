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
        $criterion = $this->route('criterion');
        $currentCategoryId = is_object($criterion) ? $criterion->category_id : null;
        $targetCategoryId = $this->input('category_id', $currentCategoryId);

        return [
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'name' => [
                'required','string','max:120',
                Rule::unique('criteria', 'name')
                    ->where(fn ($q) => $q->where('category_id', $targetCategoryId))
                    ->ignore($id),
            ],
        ];
    }
}
