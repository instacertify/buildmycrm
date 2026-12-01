<?php

namespace App\Support;

use App\Models\LabPrice;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Cache;

class PriceBook
{
    /**
     * Cached as plain rows. Redis refuses to unserialize Eloquent models.
     *
     * @return list<array<string, mixed>>
     */
    public static function offers(): array
    {
        /** @var list<array<string, mixed>> $offers */
        $offers = Cache::remember('meridian.price-book', now()->addMinutes(5), fn (): array => self::rows());

        return $offers;
    }

    public static function forget(): void
    {
        Cache::forget('meridian.price-book');
    }

    /**
     * @return list<array<string, mixed>>
     */
    private static function rows(): array
    {
        $rows = [];

        foreach (self::query() as $price) {
            $rows[] = [
                'id' => $price->id,
                'lab_id' => $price->lab_id,
                'lab_name' => $price->lab?->name,
                'lab_city' => $price->lab?->city,
                'nabl_number' => $price->lab?->nabl_number,
                'standard_id' => $price->standard_id,
                'standard_code' => $price->standard?->code,
                'standard_title' => $price->standard?->title,
                'family' => $price->standard?->family,
                'scheme' => $price->standard?->scheme,
                'price' => (float) $price->price,
                'tat_days' => $price->tat_days,
                'sample_note' => $price->sample_note,
                'accredited' => (bool) $price->accredited,
            ];
        }

        return $rows;
    }

    /**
     * @return Collection<int, LabPrice>
     */
    private static function query(): Collection
    {
        return LabPrice::query()
            ->with(['lab:id,name,code,city,nabl_number', 'standard:id,code,title,family,scheme'])
            ->orderBy('standard_id')
            ->orderBy('price')
            ->get();
    }
}
