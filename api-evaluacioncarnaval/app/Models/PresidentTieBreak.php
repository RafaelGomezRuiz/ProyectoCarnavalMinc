<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PresidentTieBreak extends Model
{
    protected $fillable = [
        'scope',
        'category_id',
        'score',
        'winner_troupe_id',
        'resolved_by',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function winnerTroupe(): BelongsTo
    {
        return $this->belongsTo(Troupe::class, 'winner_troupe_id');
    }

    public function resolver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }
}
