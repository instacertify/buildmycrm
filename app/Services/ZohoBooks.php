<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Invoice;
use App\Models\Quotation;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class ZohoBooks
{
    public function configured(): bool
    {
        foreach (['organization_id', 'client_id', 'client_secret', 'refresh_token'] as $key) {
            $value = config('services.zoho_books.'.$key);

            if (! is_string($value) || $value === '') {
                return false;
            }
        }

        return true;
    }

    public function pushEstimate(Quotation $quotation): string
    {
        $quotation->loadMissing(['customer', 'items']);
        $customer = $quotation->customer;
        abort_unless($customer instanceof Customer, 404);

        $payload = [
            'customer_id' => $this->contactId($customer),
            'estimate_number' => $quotation->number,
            'reference_number' => $quotation->number,
            'date' => $quotation->issue_date->toDateString(),
            'expiry_date' => $quotation->valid_until->toDateString(),
            'notes' => trim(($quotation->subject ?? '')."\n".($quotation->notes ?? '')),
            'line_items' => $this->lines($quotation),
        ];

        $response = $this->send('post', '/estimates', $payload);
        $estimate = $response->json('estimate');

        if (! is_array($estimate)) {
            throw new RuntimeException('Zoho Books did not return the estimate.');
        }

        $id = $estimate['estimate_id'] ?? null;
        $number = $estimate['estimate_number'] ?? $quotation->number;

        if (! is_string($id) && ! is_numeric($id)) {
            throw new RuntimeException('Zoho Books did not return an estimate id.');
        }

        $quotation->forceFill([
            'zoho_estimate_id' => (string) $id,
            'zoho_estimate_number' => is_string($number) ? $number : $quotation->number,
        ])->save();

        return (string) $id;
    }

    public function pushInvoice(Invoice $invoice): string
    {
        $invoice->loadMissing(['customer', 'items']);
        $customer = $invoice->customer;
        abort_unless($customer instanceof Customer, 404);

        $proforma = $invoice->kind === 'proforma';
        $payload = [
            'customer_id' => $this->contactId($customer),
            'reference_number' => $invoice->number,
            'date' => $invoice->issue_date->toDateString(),
            'due_date' => $invoice->due_date?->toDateString(),
            'notes' => trim(($proforma ? "PROFORMA INVOICE\n" : '').($invoice->notes ?? '')),
            'line_items' => $this->invoiceLines($invoice),
        ];

        $response = $this->send('post', '/invoices', $payload);
        $record = $response->json('invoice');

        if (! is_array($record)) {
            throw new RuntimeException('Zoho Books did not return the invoice.');
        }

        $id = $record['invoice_id'] ?? null;
        $number = $record['invoice_number'] ?? $invoice->number;

        if (! is_string($id) && ! is_numeric($id)) {
            throw new RuntimeException('Zoho Books did not return an invoice id.');
        }

        $invoice->forceFill([
            'zoho_invoice_id' => (string) $id,
            'zoho_invoice_number' => is_string($number) ? $number : $invoice->number,
        ])->save();

        return (string) $id;
    }

    private function contactId(Customer $customer): string
    {
        if (is_string($customer->zoho_contact_id) && $customer->zoho_contact_id !== '') {
            return $customer->zoho_contact_id;
        }

        $existing = $this->send('get', '/contacts', [
            'contact_name' => $customer->brand_name,
        ]);
        $contacts = $existing->json('contacts');

        if (is_array($contacts) && isset($contacts[0]) && is_array($contacts[0])) {
            $found = $contacts[0]['contact_id'] ?? null;

            if (is_string($found) || is_numeric($found)) {
                $customer->forceFill(['zoho_contact_id' => (string) $found])->save();

                return (string) $found;
            }
        }

        $created = $this->send('post', '/contacts', [
            'contact_name' => $customer->brand_name,
            'company_name' => $customer->legal_name,
            'gst_no' => $customer->gstin,
            'billing_address' => [
                'address' => $customer->address_line,
                'city' => $customer->city,
                'state' => $customer->state,
                'zip' => $customer->pin,
                'country' => $customer->country ?: 'India',
            ],
        ]);
        $contact = $created->json('contact');
        $id = is_array($contact) ? ($contact['contact_id'] ?? null) : null;

        if (! is_string($id) && ! is_numeric($id)) {
            throw new RuntimeException('Zoho Books did not return a contact id.');
        }

        $customer->forceFill(['zoho_contact_id' => (string) $id])->save();

        return (string) $id;
    }

    /**
     * @return list<array{name: string, rate: float, quantity: float, tax_percentage: float}>
     */
    private function lines(Quotation $quotation): array
    {
        $tax = (float) $quotation->tax_rate;
        $factor = $quotation->currency !== 'INR' && (float) $quotation->exchange_rate > 0
            ? (float) $quotation->exchange_rate
            : 1.0;
        $lines = [];

        foreach ($quotation->items as $item) {
            $lines[] = [
                'name' => $item->description,
                'rate' => round((float) $item->unit_price * $factor, 2),
                'quantity' => (float) $item->qty,
                'tax_percentage' => $tax > 0 ? $tax : 18.0,
            ];
        }

        return $lines;
    }

    /**
     * @return list<array{name: string, rate: float, quantity: float, tax_percentage: float}>
     */
    private function invoiceLines(Invoice $invoice): array
    {
        $taxable = (float) $invoice->subtotal;
        $rate = $taxable > 0 ? round(((float) $invoice->tax_amount / $taxable) * 100, 2) : 18.0;
        $lines = [];

        foreach ($invoice->items as $item) {
            $lines[] = [
                'name' => $item->description,
                'rate' => (float) $item->unit_price,
                'quantity' => (float) $item->qty,
                'tax_percentage' => $rate,
            ];
        }

        return $lines;
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function send(string $method, string $path, array $payload = []): Response
    {
        $organization = config('services.zoho_books.organization_id');
        $url = $this->apiBase().$path;

        $pending = Http::withToken($this->token())->acceptJson();

        if ($method === 'get') {
            $response = $pending->get($url, [...$payload, 'organization_id' => $organization]);
        } else {
            $response = $pending->post($url.'?organization_id='.$organization, $payload);
        }

        if ($response->failed()) {
            $message = $response->json('message');
            throw new RuntimeException(is_string($message) ? 'Zoho Books: '.$message : 'Zoho Books rejected the request.');
        }

        return $response;
    }

    private function token(): string
    {
        $cached = Cache::get('zoho.books.token');

        if (is_string($cached) && $cached !== '') {
            return $cached;
        }

        $response = Http::asForm()->acceptJson()->post($this->accountsBase().'/oauth/v2/token', [
            'refresh_token' => config('services.zoho_books.refresh_token'),
            'client_id' => config('services.zoho_books.client_id'),
            'client_secret' => config('services.zoho_books.client_secret'),
            'grant_type' => 'refresh_token',
        ]);

        $token = $response->json('access_token');

        if (! $response->successful() || ! is_string($token) || $token === '') {
            throw new RuntimeException('Zoho Books did not refresh the access token.');
        }

        Cache::put('zoho.books.token', $token, now()->addMinutes(45));

        return $token;
    }

    private function apiBase(): string
    {
        return 'https://www.zohoapis.'.$this->dc().'/books/v3';
    }

    private function accountsBase(): string
    {
        return 'https://accounts.zoho.'.$this->dc();
    }

    private function dc(): string
    {
        $dc = config('services.zoho_books.dc');

        return in_array($dc, ['in', 'com', 'eu', 'com.au'], true) ? $dc : 'in';
    }
}
