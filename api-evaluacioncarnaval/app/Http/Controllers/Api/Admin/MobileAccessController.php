<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\MobileAppControl;
use Illuminate\Http\Request;

class MobileAccessController extends Controller
{
    public function status()
    {
        $control = MobileAppControl::singleton();
        $active = $this->isActiveLock($control);

        if (!$active && $control->is_locked) {
            $control->update([
                'is_locked' => false,
                'lock_until' => null,
            ]);
        }

        return response()->json([
            'is_locked' => $active,
            'lock_until' => optional($control->lock_until)->toIso8601String(),
            'reason' => $control->reason,
            'updated_at' => optional($control->updated_at)->toIso8601String(),
        ]);
    }

    public function lock(Request $request)
    {
        $data = $request->validate([
            'duration_hours' => ['nullable', 'integer', 'min:1', 'max:8760'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $hours = isset($data['duration_hours']) ? (int) $data['duration_hours'] : null;
        $lockUntil = $hours ? now()->addHours($hours) : null;

        $control = MobileAppControl::singleton();
        $control->update([
            'is_locked' => true,
            'lock_until' => $lockUntil,
            'reason' => $data['reason'] ?? 'Acceso móvil deshabilitado por administración.',
            'updated_by' => (int) request()->user()->id,
        ]);

        return response()->json([
            'message' => 'App móvil bloqueada correctamente.',
            'is_locked' => true,
            'lock_until' => optional($lockUntil)->toIso8601String(),
            'reason' => $control->reason,
        ]);
    }

    public function unlock()
    {
        $control = MobileAppControl::singleton();
        $control->update([
            'is_locked' => false,
            'lock_until' => null,
            'reason' => null,
            'updated_by' => (int) request()->user()->id,
        ]);

        return response()->json([
            'message' => 'App móvil habilitada nuevamente.',
            'is_locked' => false,
            'lock_until' => null,
            'reason' => null,
        ]);
    }

    private function isActiveLock(MobileAppControl $control): bool
    {
        if (!$control->is_locked) return false;
        if (is_null($control->lock_until)) return true;
        return $control->lock_until->isFuture();
    }
}
