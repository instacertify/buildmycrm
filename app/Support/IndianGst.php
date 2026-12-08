<?php

namespace App\Support;

class IndianGst
{
    /**
     * GST state codes. Numeric codes without a leading zero are stored as
     * integers by PHP, so every lookup normalises the code back to two digits.
     * Union territories without a legislature use UTGST.
     */
    private const STATES = [
        '01' => 'Jammu and Kashmir',
        '02' => 'Himachal Pradesh',
        '03' => 'Punjab',
        '04' => 'Chandigarh',
        '05' => 'Uttarakhand',
        '06' => 'Haryana',
        '07' => 'Delhi',
        '08' => 'Rajasthan',
        '09' => 'Uttar Pradesh',
        '10' => 'Bihar',
        '11' => 'Sikkim',
        '12' => 'Arunachal Pradesh',
        '13' => 'Nagaland',
        '14' => 'Manipur',
        '15' => 'Mizoram',
        '16' => 'Tripura',
        '17' => 'Meghalaya',
        '18' => 'Assam',
        '19' => 'West Bengal',
        '20' => 'Jharkhand',
        '21' => 'Odisha',
        '22' => 'Chhattisgarh',
        '23' => 'Madhya Pradesh',
        '24' => 'Gujarat',
        '26' => 'Dadra and Nagar Haveli and Daman and Diu',
        '27' => 'Maharashtra',
        '29' => 'Karnataka',
        '30' => 'Goa',
        '31' => 'Lakshadweep',
        '32' => 'Kerala',
        '33' => 'Tamil Nadu',
        '34' => 'Puducherry',
        '35' => 'Andaman and Nicobar Islands',
        '36' => 'Telangana',
        '37' => 'Andhra Pradesh',
        '38' => 'Ladakh',
    ];

    /**
     * Place of supply for a service, then the CGST and SGST or IGST split.
     *
     * A registered recipient is taxed where their GSTIN says they are. Otherwise
     * the address on the file is used. With neither, the supply stays in the
     * supplier's state.
     *
     * @return array{
     *     supply: string,
     *     place: string,
     *     code: string,
     *     state_tax: string,
     *     cgst_rate: float,
     *     sgst_rate: float,
     *     igst_rate: float,
     *     cgst_amount: float,
     *     sgst_amount: float,
     *     igst_amount: float,
     *     tax_amount: float,
     *     total: float
     * }
     */
    public static function assess(float $taxable, ?string $state, ?string $gstin, ?float $rate = null): array
    {
        $rate ??= self::rate();
        $supplier = self::supplierCode();
        $code = self::recipientCode($state, $gstin) ?? $supplier;
        $intra = $code === $supplier;
        $half = round($rate / 2, 2);
        $cgstRate = $intra ? $half : 0.0;
        $sgstRate = $intra ? round($rate - $half, 2) : 0.0;
        $igstRate = $intra ? 0.0 : $rate;
        $taxable = round($taxable, 2);
        $cgst = $intra ? round($taxable * $cgstRate / 100, 2) : 0.0;
        $sgst = $intra ? round($taxable * $sgstRate / 100, 2) : 0.0;
        $igst = $intra ? 0.0 : round($taxable * $igstRate / 100, 2);
        $tax = round($cgst + $sgst + $igst, 2);

        return [
            'supply' => $intra ? 'intra' : 'inter',
            'place' => self::STATES[$code] ?? 'Uttar Pradesh',
            'code' => $code,
            'state_tax' => self::isUnionTerritory($code) ? 'UTGST' : 'SGST',
            'cgst_rate' => $cgstRate,
            'sgst_rate' => $sgstRate,
            'igst_rate' => $igstRate,
            'cgst_amount' => $cgst,
            'sgst_amount' => $sgst,
            'igst_amount' => $igst,
            'tax_amount' => $tax,
            'total' => round($taxable + $tax, 2),
        ];
    }

    /**
     * Columns stored on a quotation or a tax invoice.
     *
     * @return array<string, float|string>
     */
    public static function columns(float $taxable, ?string $state, ?string $gstin): array
    {
        $gst = self::assess($taxable, $state, $gstin);

        return [
            'place_of_supply' => $gst['place'],
            'gst_code' => $gst['code'],
            'supply_kind' => $gst['supply'],
            'cgst_rate' => $gst['cgst_rate'],
            'sgst_rate' => $gst['sgst_rate'],
            'igst_rate' => $gst['igst_rate'],
            'cgst_amount' => $gst['cgst_amount'],
            'sgst_amount' => $gst['sgst_amount'],
            'igst_amount' => $gst['igst_amount'],
            'tax_amount' => $gst['tax_amount'],
            'total' => $gst['total'],
        ];
    }

    public static function stateTaxLabel(?string $code): string
    {
        return self::isUnionTerritory(self::code((string) $code)) ? 'UTGST' : 'SGST';
    }

    public static function rate(): float
    {
        $rate = config('meridian.firm.tax_rate');

        return is_numeric($rate) ? (float) $rate : 18.0;
    }

    public static function supplierCode(): string
    {
        $code = config('meridian.firm.state_code');

        return is_string($code) && isset(self::STATES[$code]) ? self::code($code) : '09';
    }

    public static function sac(): string
    {
        $sac = config('meridian.firm.sac');

        return is_string($sac) && $sac !== '' ? $sac : '998346';
    }

    private static function recipientCode(?string $state, ?string $gstin): ?string
    {
        if (is_string($gstin) && preg_match('/^(\d{2})[A-Z0-9]{13}$/', strtoupper(trim($gstin)), $match) === 1) {
            if (isset(self::STATES[$match[1]])) {
                return self::code($match[1]);
            }
        }

        if (! is_string($state) || trim($state) === '') {
            return null;
        }

        $needle = strtolower(trim($state));
        $aliases = [
            'up' => '09',
            'ncr' => '09',
            'mh' => '27',
            'ka' => '29',
            'hr' => '06',
            'tn' => '33',
            'gj' => '24',
            'kl' => '32',
            'dl' => '07',
            'new delhi' => '07',
            'nct of delhi' => '07',
            'orissa' => '21',
            'odisha' => '21',
        ];

        if (isset($aliases[$needle])) {
            return $aliases[$needle];
        }

        foreach (self::STATES as $code => $name) {
            if (strtolower($name) === $needle) {
                return self::code((string) $code);
            }
        }

        return null;
    }

    private static function isUnionTerritory(string $code): bool
    {
        return str_contains(',04,26,31,35,38,', ','.$code.',');
    }

    private static function code(string $value): string
    {
        return str_pad($value, 2, '0', STR_PAD_LEFT);
    }
}
