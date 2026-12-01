<?php

namespace App\Support;

class AmountInWords
{
    public static function rupees(float $amount): string
    {
        $rupees = (int) floor(abs($amount));
        $paise = (int) round((abs($amount) - $rupees) * 100);

        if ($paise === 100) {
            $rupees++;
            $paise = 0;
        }

        $words = self::indian($rupees).' rupees';

        if ($paise > 0) {
            $words .= ' and '.self::indian($paise).' paise';
        }

        return ucfirst($words).' only';
    }

    public static function indian(int $number): string
    {
        if ($number === 0) {
            return 'zero';
        }

        $parts = [];
        $crore = intdiv($number, 10000000);
        $number %= 10000000;
        $lakh = intdiv($number, 100000);
        $number %= 100000;
        $thousand = intdiv($number, 1000);
        $number %= 1000;

        if ($crore > 0) {
            $parts[] = self::underThousand($crore).' crore';
        }

        if ($lakh > 0) {
            $parts[] = self::underThousand($lakh).' lakh';
        }

        if ($thousand > 0) {
            $parts[] = self::underThousand($thousand).' thousand';
        }

        if ($number > 0) {
            $parts[] = self::underThousand($number);
        }

        return implode(' ', $parts);
    }

    private static function underThousand(int $number): string
    {
        $parts = [];

        if ($number >= 100) {
            $parts[] = self::belowTwenty(intdiv($number, 100)).' hundred';
            $number %= 100;
        }

        if ($number >= 20) {
            $word = self::tens(intdiv($number, 10));
            if ($number % 10 !== 0) {
                $word .= ' '.self::belowTwenty($number % 10);
            }
            $parts[] = $word;
        } elseif ($number > 0) {
            $parts[] = self::belowTwenty($number);
        }

        return implode(' ', $parts);
    }

    private static function belowTwenty(int $number): string
    {
        return match ($number) {
            0 => 'zero',
            1 => 'one',
            2 => 'two',
            3 => 'three',
            4 => 'four',
            5 => 'five',
            6 => 'six',
            7 => 'seven',
            8 => 'eight',
            9 => 'nine',
            10 => 'ten',
            11 => 'eleven',
            12 => 'twelve',
            13 => 'thirteen',
            14 => 'fourteen',
            15 => 'fifteen',
            16 => 'sixteen',
            17 => 'seventeen',
            18 => 'eighteen',
            19 => 'nineteen',
            default => '',
        };
    }

    private static function tens(int $number): string
    {
        return match ($number) {
            2 => 'twenty',
            3 => 'thirty',
            4 => 'forty',
            5 => 'fifty',
            6 => 'sixty',
            7 => 'seventy',
            8 => 'eighty',
            9 => 'ninety',
            default => '',
        };
    }
}
