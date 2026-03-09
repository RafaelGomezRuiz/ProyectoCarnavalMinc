<?php

namespace App\Http\Middleware;

use App\Models\MobileAppControl;
use Closure;
use Illuminate\Http\Request;

class EnsureMobileAppUnlocked
{
    public function handle(Request $request, Closure $next)
    {
        $client = strtolower((string) $request->header('X-Client-App', ''));
        $isMobileApp = $client === 'carnaval-judge-mobile';
        if (!$isMobileApp) {
            return $next($request);
        }

        $control = MobileAppControl::singleton();

        if (!$control->is_locked) {
            return $next($request);
        }

        if ($control->lock_until && $control->lock_until->isPast()) {
            $control->update([
                'is_locked' => false,
                'lock_until' => null,
            ]);
            return $next($request);
        }

        return response()->json([
            'message' => $control->reason ?: 'La app móvil está temporalmente deshabilitada por administración.',
            'lock_until' => optional($control->lock_until)->toIso8601String(),
        ], 423);
    }
}
