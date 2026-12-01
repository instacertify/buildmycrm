<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Artisan;

class ReminderController extends Controller
{
    use AuthorizesModules;

    public function store(): RedirectResponse
    {
        $user = $this->authorizeModule('dashboard');
        abort_unless(in_array($user->role, ['director', 'manager'], true), 403);

        Artisan::call('meridian:dispatch-reminders');

        if (config('queue.default') !== 'sync') {
            Artisan::call('queue:work', [
                '--stop-when-empty' => true,
                '--tries' => 1,
                '--max-time' => 20,
            ]);
        }

        $this->toast('Reminder sweep finished.');

        return back();
    }
}
