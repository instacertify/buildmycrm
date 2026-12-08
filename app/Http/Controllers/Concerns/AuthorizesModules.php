<?php

namespace App\Http\Controllers\Concerns;

use App\Models\User;
use Inertia\Inertia;

trait AuthorizesModules
{
    protected function authorizeModule(string $module, bool $write = false): User
    {
        $user = auth()->user();

        if (! $user instanceof User || ! $user->canModule($module, $write)) {
            abort(403);
        }

        return $user;
    }

    protected function toast(string $message, string $type = 'success'): void
    {
        Inertia::flash('toast', [
            'type' => $type,
            'message' => $message,
        ]);
    }
}
