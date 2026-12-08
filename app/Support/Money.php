<?php

namespace App\Support;

class Money
{
    public static function inr(float|int|string|null $amount): string
    {
        $value = (float) $amount;
        $negative = $value < 0;
        $value = abs($value);
        $parts = explode('.', number_format($value, 2, '.', ''));
        $integer = $parts[0];
        $decimal = $parts[1] ?? '00';
        $lastThree = substr($integer, -3);
        $rest = substr($integer, 0, -3);

        if ($rest !== '') {
            $rest = preg_replace('/\B(?=(\d{2})+(?!\d))/', ',', $rest) ?? $rest;
            $integer = $rest.','.$lastThree;
        }

        return ($negative ? '-' : '').'₹'.$integer.'.'.$decimal;
    }

    public static function format(float|int|string|null $amount, ?string $currency = 'INR'): string
    {
        $code = is_string($currency) && $currency !== '' ? strtoupper($currency) : 'INR';

        if ($code === 'INR') {
            return self::inr($amount);
        }

        $value = (float) $amount;
        $formatted = number_format(abs($value), 2, '.', ',');

        return ($value < 0 ? '-' : '').$code.' '.$formatted;
    }
}
