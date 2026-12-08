<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>{{ $invoice->number }}</title>
    <style>
        @page { margin: 14mm 14mm 16mm 14mm; }
        body { font-family: DejaVu Sans, sans-serif; color: #0d2538; font-size: 10.5px; line-height: 1.45; }
        .rule { background: #225175; height: 6px; }
        .accent { background: #ef6a24; height: 3px; }
        .logo { height: 34px; }
        .legal { font-size: 9px; letter-spacing: 0.4px; color: #5b7086; text-transform: uppercase; }
        .doc { font-size: 13px; letter-spacing: 2px; color: #225175; font-weight: bold; text-align: right; }
        .muted { color: #5c6775; }
        .label { font-size: 8px; letter-spacing: 1px; text-transform: uppercase; color: #7b8694; }
        table { width: 100%; border-collapse: collapse; }
        .meta td { vertical-align: top; padding: 2px 0; }
        .box { border: 1px solid #e4e7ec; padding: 10px 12px; }
        .lines th { text-align: left; font-size: 8px; letter-spacing: 0.8px; text-transform: uppercase; color: #225175; border-bottom: 1.5px solid #225175; padding: 6px 4px; }
        .lines td { border-bottom: 1px solid #eceff3; padding: 7px 4px; vertical-align: top; }
        .right { text-align: right; }
        .totals td { padding: 3px 4px; }
        .grand { font-size: 13px; font-weight: bold; color: #225175; }
        .footer { font-size: 8.5px; color: #7b8694; border-top: 1px solid #e4e7ec; padding-top: 8px; }
    </style>
</head>
<body>
    @php
        $firm = is_array($firm) ? $firm : [];
        $address = isset($firm['address']) && is_array($firm['address']) ? $firm['address'] : [];
        $bank = isset($firm['bank']) && is_array($firm['bank']) ? $firm['bank'] : [];
        $customer = $invoice->customer;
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
                    @if (! empty($firm['gstin']))
                        <br>GSTIN {{ $firm['gstin'] }}
                    @endif
                </div>
            </td>
            <td style="width: 42%;">
                <div class="doc">{{ $invoice->kind === 'proforma' ? 'PROFORMA INVOICE' : 'TAX INVOICE' }}</div>
                <table class="meta" style="margin-top: 8px;">
                    <tr><td class="label">Number</td><td class="right">{{ $invoice->number }}</td></tr>
                    <tr><td class="label">Issued</td><td class="right">{{ $invoice->issue_date?->format('d M Y') }}</td></tr>
                    <tr><td class="label">Due</td><td class="right">{{ $invoice->due_date?->format('d M Y') }}</td></tr>
                    <tr><td class="label">Place of supply</td><td class="right">{{ $invoice->place_of_supply }} ({{ $invoice->gst_code }})</td></tr>
                    <tr><td class="label">Reverse charge</td><td class="right">No</td></tr>
                </table>
            </td>
        </tr>
    </table>

    <div class="box" style="margin-top: 14px;">
        <div class="label">Bill to</div>
        <div style="font-size: 13px; font-weight: bold; margin-top: 4px;">{{ $customer?->legal_name }}</div>
        <div class="muted">
            {{ $customer?->address_line }}<br>
            {{ collect([$customer?->city, $customer?->state, $customer?->pin])->filter()->implode(', ') }}
            @if ($customer?->gstin)
                <br>GSTIN {{ $customer->gstin }}
            @endif
        </div>
    </div>

    <table class="lines" style="margin-top: 14px;">
        <thead>
            <tr>
                <th style="width: 28px;">#</th>
                <th>Description</th>
                <th>SAC</th>
                <th class="right">Qty</th>
                <th class="right">Rate</th>
                <th class="right">Taxable value</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($invoice->items as $item)
                <tr>
                    <td>{{ $loop->iteration }}</td>
                    <td>{{ $item->description }}</td>
                    <td>{{ $item->sac ?: ($firm['sac'] ?? '998346') }}</td>
                    <td class="right">{{ rtrim(rtrim(number_format((float) $item->qty, 2, '.', ''), '0'), '.') }}</td>
                    <td class="right">{{ \App\Support\Money::inr((float) $item->unit_price) }}</td>
                    <td class="right">{{ \App\Support\Money::inr((float) $item->amount) }}</td>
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
                    @include('pdf.gst-rows', [
                        'taxable' => $invoice->subtotal,
                        'cgst_rate' => $invoice->cgst_rate,
                        'cgst_amount' => $invoice->cgst_amount,
                        'sgst_rate' => $invoice->sgst_rate,
                        'sgst_amount' => $invoice->sgst_amount,
                        'igst_rate' => $invoice->igst_rate,
                        'igst_amount' => $invoice->igst_amount,
                        'tax_rate' => 18,
                        'tax_amount' => $invoice->tax_amount,
                        'state_tax' => $state_tax ?? 'SGST',
                    ])
                    <tr>
                        <td class="grand">Total</td>
                        <td class="right grand">{{ \App\Support\Money::inr((float) $invoice->total) }}</td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    <div class="footer" style="margin-top: 22px;">
        SAC {{ $firm['sac'] ?? '998346' }} {{ $firm['sac_description'] ?? '' }}.
        Tax is CGST and {{ $state_tax ?? 'SGST' }} when the place of supply is the supplier's state, and IGST otherwise.
        @if (! empty($bank['account']))
            Remit to {{ $bank['name'] ?? '' }}, A/c {{ $bank['account'] }}, IFSC {{ $bank['ifsc'] ?? '' }}.
        @endif
        <br>{{ $firm['legal_name'] ?? '' }} · {{ $firm['signatory'] ?? '' }}, {{ $firm['signatory_title'] ?? '' }}
    </div>
</body>
</html>
