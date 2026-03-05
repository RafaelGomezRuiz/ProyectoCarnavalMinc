<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class EnsureUserRole
{
    public function handle(Request $request, Closure $next, string $role)
    {
        $user = $request->user();

        $allowedRoles = [$role];
        if ($role === 'admin') {
            $allowedRoles[] = 'supervisor';
        }

        if (!$user || !in_array($user->role, $allowedRoles, true)) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        return $next($request);
    }
}
