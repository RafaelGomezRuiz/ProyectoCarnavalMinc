<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MobileAppControl extends Model
{
    protected $fillable = [
        'is_locked',
        'lock_until',
        'reason',
        'updated_by',
    ];

    protected $casts = [
        'is_locked' => 'boolean',
        'lock_until' => 'datetime',
    ];

    public function updatedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public static function singleton(): self
    {
        return self::query()->firstOrCreate(
            ['id' => 1],
            ['is_locked' => false]
        );
    }
}
