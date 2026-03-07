<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Category extends Model
{
    protected $fillable = [
        'name','description',
        'province_id',
        'is_closed','closed_at','closed_by',
        'allow_vote_edit',
    ];

    protected $casts = [
        'is_closed' => 'boolean',
        'allow_vote_edit' => 'boolean',
        'closed_at' => 'datetime',
    ];

    public function troupes(): HasMany
    {
        return $this->hasMany(Troupe::class);
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(JudgeAssignment::class);
    }

    public function province(): BelongsTo
    {
        return $this->belongsTo(Province::class);
    }

    public function closedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'closed_by');
    }
}
