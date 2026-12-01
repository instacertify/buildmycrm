@if ((float) $cgst_amount > 0 || (float) $igst_amount > 0)
    @if ((float) $cgst_amount > 0)
        <tr>
            <td class="muted">CGST {{ rtrim(rtrim(number_format((float) $cgst_rate, 2, '.', ''), '0'), '.') }}%</td>
            <td class="right">{{ \App\Support\Money::inr((float) $cgst_amount) }}</td>
        </tr>
        <tr>
            <td class="muted">{{ $state_tax ?? 'SGST' }} {{ rtrim(rtrim(number_format((float) $sgst_rate, 2, '.', ''), '0'), '.') }}%</td>
            <td class="right">{{ \App\Support\Money::inr((float) $sgst_amount) }}</td>
        </tr>
    @else
        <tr>
            <td class="muted">IGST {{ rtrim(rtrim(number_format((float) $igst_rate, 2, '.', ''), '0'), '.') }}%</td>
            <td class="right">{{ \App\Support\Money::inr((float) $igst_amount) }}</td>
        </tr>
    @endif
@else
    <tr>
        <td class="muted">GST {{ rtrim(rtrim(number_format((float) $tax_rate, 2, '.', ''), '0'), '.') }}%</td>
        <td class="right">{{ \App\Support\Money::inr((float) $tax_amount) }}</td>
    </tr>
@endif
