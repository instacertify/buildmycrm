<?php

namespace App\Support;

class QuoteMath
{
    /**
     * @param  list<array<string, mixed>>  $items
     * @return array{items: list<array<string, mixed>>, subtotal: float, tax_rate: float, tax_amount: float, total: float}
     */
    public static function summarize(array $items, float $taxRate): array
    {
        $normalized = [];
        $subtotal = 0.0;

        foreach ($items as $item) {
            $qty = round((float) ($item['qty'] ?? 1), 2);
            $unit = round((float) ($item['unit_price'] ?? 0), 2);
            $amount = round($qty * $unit, 2);
            $subtotal += $amount;
            $item['qty'] = $qty;
            $item['unit_price'] = $unit;
            $item['amount'] = $amount;
            $normalized[] = $item;
        }

        $subtotal = round($subtotal, 2);
        $tax = round($subtotal * $taxRate / 100, 2);

        return [
            'items' => $normalized,
            'subtotal' => $subtotal,
            'tax_rate' => $taxRate,
            'tax_amount' => $tax,
            'total' => round($subtotal + $tax, 2),
        ];
    }
}
