<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>{{ $quotation->number }}</title>
    <style>
        @page { margin: 14mm 14mm 16mm 14mm; }
        body { font-family: DejaVu Sans, sans-serif; color: #0d2538; font-size: 10.5px; line-height: 1.45; }
        .rule { background: #225175; height: 6px; }
        .accent { background: #ef6a24; height: 3px; }
        .logo { height: 34px; }
        .legal { font-size: 9px; letter-spacing: 0.4px; color: #5b7086; text-transform: uppercase; }
        .doc { font-size: 13px; letter-spacing: 3px; color: #225175; font-weight: bold; text-align: right; }
        .muted { color: #5c6775; }
        .label { font-size: 8px; letter-spacing: 1px; text-transform: uppercase; color: #7b8694; }
        table { width: 100%; border-collapse: collapse; }
        .meta td { vertical-align: top; padding: 2px 0; }
        .box { border: 1px solid #e4e7ec; padding: 10px 12px; }
        .lines { table-layout: fixed; }
        .lines th { text-align: left; font-size: 8px; letter-spacing: 0.6px; text-transform: uppercase; color: #225175; border-bottom: 1.5px solid #225175; padding: 6px 4px; }
        .lines td { border-bottom: 1px solid #eceff3; padding: 7px 4px; vertical-align: top; }
        .num { text-align: right; white-space: nowrap; }
        .right { text-align: right; }
        .totals td { padding: 3px 4px; }
        .grand { font-size: 13px; font-weight: bold; color: #225175; }
        .terms { font-size: 9px; color: #3d4754; }
        .footer { font-size: 8.5px; color: #7b8694; border-top: 1px solid #e4e7ec; padding-top: 8px; }
    </style>
</head>
<body>
    @php
        $firm = is_array($firm) ? $firm : [];
        $address = isset($firm['address']) && is_array($firm['address']) ? $firm['address'] : [];
        $bank = isset($firm['bank']) && is_array($firm['bank']) ? $firm['bank'] : [];
        $customer = $quotation->customer;
    @endphp

    <div class="rule"></div>
    <div class="accent"></div>

    <table style="margin-top: 14px;">
        <tr>
            <td>
                <img class="logo" src="{{ public_path('brand/instacertify-logo.png') }}" alt="Instacertify">
                <div class="legal">{{ $firm['legal_name'] ?? 'Instacertify Labs Private Limited' }}</div>
                <div class="muted" style="margin-top: 6px;">
                    @foreach ($address as $line)
                        {{ $line }}<br>
                    @endforeach
                    {{ $firm['phone'] ?? '' }} · {{ $firm['email'] ?? '' }}
                </div>
            </td>
            <td style="width: 42%;">
                <div class="doc">QUOTATION</div>
                <table class="meta" style="margin-top: 8px;">
                    <tr><td class="label">Number</td><td class="right">{{ $quotation->number }}</td></tr>
                    <tr><td class="label">Issued</td><td class="right">{{ $quotation->issue_date?->format('d M Y') }}</td></tr>
                    <tr><td class="label">Valid until</td><td class="right">{{ $quotation->valid_until?->format('d M Y') }}</td></tr>
                    @if (! empty($firm['gstin']))
                        <tr><td class="label">GSTIN</td><td class="right">{{ $firm['gstin'] }}</td></tr>
                    @endif
                </table>
            </td>
        </tr>
    </table>

    <div class="box" style="margin-top: 16px;">
        <div class="label">Prepared for</div>
        <div style="font-size: 13px; font-weight: bold; margin-top: 4px;">{{ $customer?->legal_name }}</div>
        <div class="muted">
            @if ($customer?->brand_name && $customer->brand_name !== $customer->legal_name)
                {{ $customer->brand_name }}<br>
            @endif
            {{ $customer?->address_line }}<br>
            {{ collect([$customer?->city, $customer?->state, $customer?->pin])->filter()->implode(', ') }}
            @if ($customer?->gstin)
                <br>GSTIN {{ $customer->gstin }}
            @endif
        </div>
    </div>

    <div style="margin: 16px 0 8px; font-size: 12px;">
        <span class="label">Subject</span><br>
        <strong>{{ $quotation->subject }}</strong>
        @php
            $serviceNames = collect($quotation->quoted_services ?? [])
                ->map(fn ($service) => is_array($service) ? ($service['name'] ?? null) : null)
                ->filter();
        @endphp
        @if ($serviceNames->isNotEmpty() || $quotation->timeline)
            <div class="muted" style="margin-top: 2px;">
                {{ collect([$serviceNames->isNotEmpty() ? $serviceNames->implode(', ') : $quotation->certification_type, $quotation->timeline ? 'Estimated timeline: '.$quotation->timeline : null])->filter()->implode(' · ') }}
            </div>
        @endif
        <div class="muted" style="margin-top: 3px;">
            SAC {{ $firm['sac'] ?? '998346' }} · {{ $firm['sac_description'] ?? 'Technical testing and analysis services' }}
            · Place of supply {{ $quotation->place_of_supply }} ({{ $quotation->gst_code }})
        </div>
    </div>

    @if ($quotation->notes)
        <div class="muted" style="margin-bottom: 10px;">{{ $quotation->notes }}</div>
    @endif

    <table class="lines">
        <thead>
            <tr>
                <th style="width: 6%;">#</th>
                <th style="width: 32%;">Description</th>
                <th style="width: 14%;">Standard</th>
                <th style="width: 16%;">Laboratory</th>
                <th class="num" style="width: 8%;">TAT</th>
                <th class="num" style="width: 7%;">Qty</th>
                <th class="num" style="width: 8%;">Rate</th>
                <th class="num" style="width: 9%;">Amount</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($quotation->items as $item)
                <tr>
                    <td>{{ $loop->iteration }}</td>
                    <td>
                        {{ $item->description }}
                        @if ($item->destination && $item->destination !== 'Payable to Instacertify')
                            <div class="muted" style="font-size: 8.5px;">{{ $item->destination }}</div>
                        @endif
                    </td>
                    <td>{{ $item->standard?->code ?? '—' }}</td>
                    <td>{{ $item->lab?->name ?? '—' }}</td>
                    <td class="num">{{ $item->tat_days ? $item->tat_days.' d' : '—' }}</td>
                    <td class="num">{{ rtrim(rtrim(number_format((float) $item->qty, 2, '.', ''), '0'), '.') }}</td>
                    <td class="num">{{ \App\Support\Money::format((float) $item->unit_price, $quotation->currency) }}</td>
                    <td class="num">{{ \App\Support\Money::format((float) $item->amount, $quotation->currency) }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <table style="margin-top: 8px;">
        <tr>
            <td style="width: 58%; vertical-align: top; padding-right: 16px;">
                <div class="label">Amount in words</div>
                <div style="margin-top: 4px;">{{ $words }}</div>
            </td>
            <td>
                <table class="totals">
                    <tr>
                        <td class="muted">Subtotal</td>
                        <td class="right">{{ \App\Support\Money::format((float) $quotation->subtotal, $quotation->currency) }}</td>
                    </tr>
                    @include('pdf.gst-rows', [
                        'taxable' => $quotation->subtotal,
                        'cgst_rate' => $quotation->cgst_rate,
                        'cgst_amount' => $quotation->cgst_amount,
                        'sgst_rate' => $quotation->sgst_rate,
                        'sgst_amount' => $quotation->sgst_amount,
                        'igst_rate' => $quotation->igst_rate,
                        'igst_amount' => $quotation->igst_amount,
                        'tax_rate' => $quotation->tax_rate,
                        'tax_amount' => $quotation->tax_amount,
                        'state_tax' => $state_tax ?? 'SGST',
                        'currency' => $quotation->currency,
                    ])
                    <tr>
                        <td class="grand">Total</td>
                        <td class="right grand">{{ \App\Support\Money::format((float) $quotation->total, $quotation->currency) }}</td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    @if (is_array($quotation->sections) && count($quotation->sections) > 0)
        @foreach ($quotation->sections as $sectionKey => $sectionBody)
            @if (is_string($sectionBody) && trim($sectionBody) !== '')
                <div style="margin-top: 12px;">
                    <div class="label">{{ str_replace('_', ' ', (string) $sectionKey) }}</div>
                    <div class="terms" style="white-space: pre-line; margin-top: 3px;">{{ $sectionBody }}</div>
                </div>
            @endif
        @endforeach
    @endif

    <div style="margin-top: 16px;">
        <div class="label">Terms</div>
        <div class="terms" style="white-space: pre-line; margin-top: 4px;">{{ $quotation->terms }}</div>
    </div>

    <table style="margin-top: 22px;">
        <tr>
            <td style="width: 60%;" class="muted">
                @if (! empty($bank['account']))
                    Remit to {{ $bank['name'] ?? '' }}<br>
                    A/c {{ $bank['account'] }} · IFSC {{ $bank['ifsc'] ?? '' }}
                @else
                    {{ $firm['website'] ?? '' }}<br>
                    {{ $firm['email'] ?? '' }}
                @endif
            </td>
            <td class="right">
                <div style="height: 36px;"></div>
                <strong>{{ $firm['signatory'] ?? '' }}</strong><br>
                <span class="muted">{{ $firm['signatory_title'] ?? '' }}</span>
            </td>
        </tr>
    </table>

    <div class="footer" style="margin-top: 18px;">
        {{ $firm['legal_name'] ?? '' }}
        @if (! empty($firm['cin'])) · CIN {{ $firm['cin'] }} @endif
        @if (! empty($firm['pan'])) · PAN {{ $firm['pan'] }} @endif
        @if (! empty($firm['gstin'])) · GSTIN {{ $firm['gstin'] }} @endif
        <br>This quotation is a commercial offer for testing coordination and certification support. Laboratory reports are issued by the named partner laboratory.
    </div>
</body>
</html>
