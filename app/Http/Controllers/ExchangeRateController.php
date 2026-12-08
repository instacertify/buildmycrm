<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\User;
use App\Support\WeeklyRates;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ExchangeRateController extends Controller
{
    use AuthorizesModules;

    public function index(WeeklyRates $rates): Response
    {
        $this->director();

        return Inertia::render('settings/exchange', [
            'exchange' => $rates->snapshot(),
        ]);
    }

    public function store(Request $request, WeeklyRates $rates): RedirectResponse
    {
        $user = $this->director();
        $data = $request->validate([
            'rates' => ['required', 'array'],
            'rates.*' => ['nullable', 'numeric', 'min:0.0001', 'max:100000'],
        ]);

        $input = [];

        foreach ($rates->foreign() as $currency) {
            $value = $data['rates'][$currency] ?? null;

            if (is_numeric($value)) {
                $input[$currency] = (float) $value;
            }
        }

        if ($input === []) {
            $this->toast('Enter at least one exchange rate.', 'warning');

            return back();
        }

        $rates->publish($user, $input);
        $this->toast('This week\'s exchange rates are saved.');

        return back();
    }

    private function director(): User
    {
        $user = $this->authorizeModule('dashboard');
        abort_unless($user->role === 'director', 403);

        return $user;
    }
}
