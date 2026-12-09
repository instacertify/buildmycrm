<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>{{ $brand }} labels {{ $order->code }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; color: #0c2340; margin: 24px; background: #fff; }
        h1 { font-size: 18px; margin: 0 0 4px; }
        .muted { color: #5c6775; font-size: 12px; }
        .sheet { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 20px; }
        .label { width: 280px; border: 1px solid #e6e8ec; border-top: 8px solid #ef6a24; background: #fff; padding: 14px; }
        .brand { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
        .brand img { height: 28px; width: auto; }
        .brand strong { font-size: 14px; letter-spacing: 0.2px; }
        .code { font-weight: 700; font-size: 16px; margin-top: 8px; }
        .trf { color: #5c6775; font-size: 12px; }
        .qr svg { width: 168px; height: 168px; display: block; }
        button, .actions a { font: inherit; }
        .actions { margin-top: 16px; display: flex; gap: 8px; align-items: center; }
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
            <div class="label" data-scan="{{ $label['url'] }}">
                <div class="brand">
                    <img src="{{ asset('brand/instacertify-logo.png') }}" alt="{{ $brand }}">
                </div>
                <div class="qr">{!! $label['svg'] !!}</div>
                <div class="code">{{ $label['code'] }}</div>
                <div class="trf">TRF {{ $label['trf'] }}</div>
                <div class="muted">Scan to authenticate this sample.</div>
            </div>
        @endforeach
    </div>
</body>
</html>
