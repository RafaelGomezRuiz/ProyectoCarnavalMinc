<?php

namespace App\Http\Requests\Judge;

use Illuminate\Foundation\Http\FormRequest;

class SubmitTroupeVotesRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'troupe_id' => ['required','integer','exists:troupes,id'],
            'scores' => ['required','array','min:1'],
            // scores: { criterion_id: score }
            'scores.*' => ['required','integer','min:1','max:10'],
        ];
    }

    public function messages(): array
    {
        return [
            'scores.*.min' => 'La puntuación mínima es 1.',
            'scores.*.max' => 'La puntuación máxima es 10.',
        ];
    }
}
