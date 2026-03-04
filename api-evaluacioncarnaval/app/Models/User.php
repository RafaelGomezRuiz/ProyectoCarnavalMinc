<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Tymon\JWTAuth\Contracts\JWTSubject;

class User extends Authenticatable implements JWTSubject
{
    use HasFactory, Notifiable;

    public const ROL_ADMIN = 'admin';
    public const ROL_JUDGE = 'judge';
    public const ROL_SUPERVISOR = 'supervisor';

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'is_president',
        'rol',
        'localidad_id',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_president' => 'boolean',
        ];
    }

    // --- MÉTODOS REQUERIDOS POR JWTSubject ---

    /**
     * Get the identifier that will be stored in the subject claim of the JWT.
     *
     * @return mixed
     */
    public function getJWTIdentifier()
    {
        return $this->getKey();
    }

    /**
     * Return a key value array, containing any custom claims to be added to the JWT.
     *
     * @return array
     */
    public function getJWTCustomClaims()
    {
        return [
            // Exponemos ambas claves para compatibilidad con código legado.
            'role' => $this->role,
            'rol' => $this->role,
            'is_president' => (bool) $this->is_president,
        ];
    }

    /**
     * Compatibilidad con código legado que aún lee $user->rol.
     */
    public function getRolAttribute(): ?string
    {
        return $this->attributes['role'] ?? null;
    }

    /**
     * Compatibilidad con código legado que aún asigna $user->rol.
     */
    public function setRolAttribute(?string $value): void
    {
        $this->attributes['role'] = $value;
    }

    public function localidad()
    {
        return $this->belongsTo(Localidad::class);
    }
}
