<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>{{ $standard->code }}</title>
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
        td, th { vertical-align: top; }
        .box { border: 1px solid #d3e2ec; padding: 10px 12px; }
        .lines { margin-top: 14px; }
        .lines th { text-align: left; font-size: 8px; letter-spacing: 1px; text-transform: uppercase; color: #7b8694; border-bottom: 1px solid #d3e2ec; padding: 6px 4px; }
        .lines td { border-bottom: 1px solid #eef3f7; padding: 7px 4px; }
        .num { text-align: right; white-space: nowrap; }
    </style>
</head>
<body>
    @php
        $firm = is_array($firm) ? $firm : [];
        $logo = public_path('brand/instacertify-logo.png');
        $prices = $standard->prices->sortBy('price')->values();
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
                <div class="doc">STANDARD</div>
                <div class="muted" style="text-align: right; margin-top: 6px;">{{ $standard->code }}</div>
            </td>
        </tr>
    </table>
    <div class="box" style="margin-top: 16px;">
        <div class="label">{{ $standard->family }} · {{ $standard->scheme }}</div>
        <div style="margin-top: 4px; font-size: 16px; font-weight: bold;">{{ $standard->title }}</div>
        @if ($standard->summary)
            <p class="muted" style="margin: 8px 0 0;">{{ $standard->summary }}</p>
        @endif
    </div>
    <p class="muted" style="margin-top: 12px;">Laboratories on this desk that run {{ $standard->code }}. The same standard can be offered by more than one laboratory.</p>
    <table class="lines">
        <thead>
            <tr>
                <th>Laboratory</th>
                <th>City</th>
                <th class="num">Price</th>
                <th class="num">Lead time</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($prices as $price)
                <tr>
                    <td>{{ $price->lab?->name }}</td>
                    <td>{{ $price->lab?->city }}</td>
                    <td class="num">₹{{ number_format((float) $price->price, 2) }}</td>
                    <td class="num">{{ $price->tat_days }} days</td>
                </tr>
            @empty
                <tr>
                    <td colspan="4" class="muted">No laboratory is priced for this standard yet.</td>
                </tr>
            @endforelse
        </tbody>
    </table>
    <p class="muted" style="margin-top: 16px;">Desk copy for coordination. It is not a substitute for the published standard.</p>
</body>
</html>
