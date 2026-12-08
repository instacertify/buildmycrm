<?php

namespace App\Support;

use App\Models\ExchangeRate;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Carbon;

class WeeklyRates
{
    public function weekStart(): CarbonImmutable
    {
        return CarbonImmutable::now('Asia/Kolkata')->startOfWeek(Carbon::MONDAY);
    }

    /**
     * @return array<string, array{label: string, symbol: string}>
     */
    public function currencies(): array
    {
        $currencies = config('meridian.currencies');

        return is_array($currencies) ? $currencies : [];
    }

    /**
     * @return list<string>
     */
    public function foreign(): array
    {
        return array_values(array_filter(
            array_keys($this->currencies()),
            fn (string $code): bool => $code !== 'INR',
        ));
    }

    /**
     * @return array<string, float>
     */
    public function rates(): array
    {
        $rates = [];

        foreach (ExchangeRate::query()->whereDate('week_start', $this->weekStart()->toDateString())->get() as $rate) {
            $rates[$rate->currency] = (float) $rate->inr_per_unit;
        }

        return $rates;
    }

    public function rate(string $currency): ?float
    {
        if ($currency === 'INR') {
            return 1.0;
        }

        return $this->rates()[$currency] ?? null;
    }

    /**
     * @return list<string>
     */
    public function missing(): array
    {
        $known = $this->rates();

        return array_values(array_filter(
            $this->foreign(),
            fn (string $code): bool => ! isset($known[$code]),
        ));
    }

    /**
     * @param  array<string, float|int|string>  $rates
     */
    public function publish(User $user, array $rates): void
    {
        $week = $this->weekStart()->toDateString();

        foreach ($this->foreign() as $currency) {
            if (! isset($rates[$currency]) || ! is_numeric($rates[$currency])) {
                continue;
            }

            ExchangeRate::query()->updateOrCreate(
                ['currency' => $currency, 'week_start' => $week],
                ['inr_per_unit' => round((float) $rates[$currency], 4), 'user_id' => $user->id],
            );
        }
    }

    /**
     * @return array{week_start: string, week_label: string, rates: array<string, float>, missing: list<string>, currencies: array<string, array{label: string, symbol: string}>}
     */
    public function snapshot(): array
    {
        $start = $this->weekStart();
        $rates = $this->rates();
        $missing = array_values(array_filter(
            $this->foreign(),
            fn (string $code): bool => ! isset($rates[$code]),
        ));

        return [
            'week_start' => $start->toDateString(),
            'week_label' => $start->format('j M Y'),
            'rates' => $rates,
            'missing' => $missing,
            'currencies' => $this->currencies(),
        ];
    }
}
