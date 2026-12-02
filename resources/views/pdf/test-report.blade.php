<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>{{ $order->code }} report</title>
    <style>
        @page { margin: 14mm; }
        body { font-family: DejaVu Sans, sans-serif; color: #0d2538; font-size: 11px; line-height: 1.45; }
        .rule { background: #225175; height: 6px; }
        .accent { background: #ef6a24; height: 3px; }
        .logo { height: 34px; }
        .legal { font-size: 9px; letter-spacing: 0.4px; color: #5b7086; text-transform: uppercase; }
        .doc { font-size: 13px; letter-spacing: 2px; color: #225175; font-weight: bold; text-align: right; }
        .muted { color: #5c6775; }
        .label { font-size: 8px; letter-spacing: 1px; text-transform: uppercase; color: #7b8694; }
        table { width: 100%; border-collapse: collapse; }
        td { vertical-align: top; padding: 3px 0; }
        .box { border: 1px solid #d3e2ec; padding: 10px 12px; }
    </style>
</head>
<body>
    @php
        $firm = is_array($firm) ? $firm : [];
        $address = isset($firm['address']) && is_array($firm['address']) ? $firm['address'] : [];
        $logo = public_path('brand/instacertify-logo.png');
    @endphp
    <div class="rule"></div>
    <div class="accent"></div>
    <table style="margin-top: 14px;">
        <tr>
            <td>
                @if (is_file($logo))
                    <img class="logo" src="{{ $logo }}" alt="Instacertify">
                @endif
                <div class="legal" style="margin-top: 8px;">{{ $firm['legal_name'] ?? 'Instacertify' }}</div>
            </td>
            <td>
                <div class="doc">TEST REPORT</div>
                <div class="muted" style="text-align: right; margin-top: 6px;">{{ $order->code }}</div>
            </td>
        </tr>
    </table>
    <table style="margin-top: 16px;">
        <tr>
            <td style="width: 50%; padding-right: 8px;">
                <div class="box">
                    <div class="label">Customer</div>
                    <div style="margin-top: 4px; font-weight: bold;">{{ $customer->legal_name }}</div>
                    <div class="muted">{{ $customer->brand_name }}</div>
                    <div class="muted">
                        {{ $customer->address_line }}<br>
                        {{ collect([$customer->city, $customer->state, $customer->pin])->filter()->implode(', ') }}
                    </div>
                    <div class="muted">GSTIN {{ $customer->gstin ?: '—' }}</div>
                </div>
            </td>
            <td style="width: 50%; padding-left: 8px;">
                <div class="box">
                    <div class="label">Work</div>
                    <table style="margin-top: 4px;">
                        <tr><td class="muted">Project</td><td>{{ $order->project?->code ?? '—' }} {{ $order->project?->name }}</td></tr>
                        <tr><td class="muted">Standard</td><td>{{ $order->standard?->code ?? '—' }}</td></tr>
                        <tr><td class="muted">Laboratory</td><td>{{ $order->lab?->name ?? '—' }}</td></tr>
                        <tr><td class="muted">Sample</td><td>{{ $order->sample_code ?: '—' }}</td></tr>
                        <tr><td class="muted">Report date</td><td>{{ $order->report_on?->format('d M Y') }}</td></tr>
                        <tr><td class="muted">Owner</td><td>{{ $order->owner?->name ?? '—' }}</td></tr>
                    </table>
                </div>
            </td>
        </tr>
    </table>
    @if ($order->notes)
        <p style="margin-top: 14px;">{{ $order->notes }}</p>
    @endif
    <p class="muted" style="margin-top: 18px;">Filed on the customer record at {{ $address['city'] ?? 'Lucknow' }}. This sheet is the desk copy of the issued report.</p>
</body>
</html>
