<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Labels {{ $order->code }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; color: #0d2538; margin: 24px; }
        h1 { font-size: 18px; margin-bottom: 4px; }
        .muted { color: #5c6775; font-size: 12px; }
        .sheet { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 20px; }
        .label { width: 280px; border: 1px solid #d0d5dd; border-top: 6px solid #ef6a24; padding: 12px; }
        .trf { font-family: ui-monospace, monospace; font-weight: 700; letter-spacing: 0.4px; }
        svg { width: 100%; height: 64px; }
        button, .actions a { font: inherit; }
        .actions { margin-top: 16px; display: flex; gap: 8px; }
        @media print { .actions { display: none; } body { margin: 0; } }
    </style>
</head>
<body>
    <h1>{{ $order->code }}</h1>
    <p class="muted">
        {{ $order->customer?->brand_name }}
        · {{ $order->standard?->code }}
        · {{ $order->lab?->name }}
    </p>
    @if (! empty($product['product_name']))
        <p class="muted">Product: {{ $product['product_name'] }} {{ $product['model'] ?? '' }} {{ $product['brand'] ?? '' }}</p>
    @endif
    <div class="actions">
        <button type="button" onclick="window.print()">Print labels</button>
        <form method="post" action="{{ route('testing.labels.store', $order) }}">
            @csrf
            <button type="submit">Add another sample</button>
        </form>
        <a href="{{ route('testing.index') }}">Back to testing</a>
    </div>
    <div class="sheet">
        @foreach ($labels as $label)
            <div class="label">
                <div class="trf">TRF {{ $label['trf'] }}</div>
                <div class="muted">{{ $label['code'] }}</div>
                {!! $label['svg'] !!}
                <div class="muted">Paste on the product. The bars are the TRF number.</div>
            </div>
        @endforeach
    </div>
</body>
</html>
