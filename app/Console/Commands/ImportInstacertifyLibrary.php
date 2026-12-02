<?php

namespace App\Console\Commands;

use App\Models\Customer;
use App\Models\CustomerContact;
use App\Models\Lab;
use App\Models\LabPrice;
use App\Models\Lead;
use App\Models\QuotationTemplate;
use App\Models\Standard;
use App\Support\DriveLibrary;
use App\Support\PriceBook;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class ImportInstacertifyLibrary extends Command
{
    protected $signature = 'meridian:import-library';

    protected $description = 'Import the Instacertify quotation, customer, lead and laboratory libraries';

    public function handle(): int
    {
        $templates = $this->rows('quotation_templates.json');
        $customers = $this->rows('customers.json');
        $leads = $this->rows('leads.json');
        $labs = $this->rows('laboratories.json');

        foreach ($templates as $row) {
            $external = $this->text($row, 'external_id');
            $name = $this->text($row, 'name');

            if ($external === null || $name === null) {
                continue;
            }

            $existing = QuotationTemplate::query()->where('external_id', $external)->first();

            if ($existing instanceof QuotationTemplate && $existing->customized) {
                continue;
            }

            QuotationTemplate::query()->updateOrCreate(
                ['external_id' => $external],
                [
                    'name' => $name,
                    'kind' => $this->kind($this->text($row, 'kind')),
                    'family' => $this->text($row, 'family'),
                    'service_name' => $this->text($row, 'service_name'),
                    'certification_type' => $this->text($row, 'certification_type'),
                    'standard' => $this->text($row, 'standard'),
                    'timeline' => $this->text($row, 'timeline'),
                    'validity_days' => $this->int($row, 'validity_days'),
                    'active' => ($row['active'] ?? true) !== false,
                    'sections' => $this->mapOfStrings($row['sections'] ?? []),
                    'cost_lines' => $this->listOfRows($row['cost_lines'] ?? []),
                    'test_lines' => $this->listOfRows($row['test_lines'] ?? []),
                ],
            );
        }

        foreach ($customers as $row) {
            $this->customer($row);
        }

        foreach ($leads as $row) {
            $this->lead($row);
        }

        foreach ($labs as $row) {
            $this->laboratory($row);
        }

        PriceBook::forget();
        $this->info(sprintf(
            'Library imported: %d formats, %d customers, %d leads, %d laboratories.',
            count($templates),
            count($customers),
            count($leads),
            count($labs),
        ));

        return self::SUCCESS;
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function customer(array $row): void
    {
        $external = $this->text($row, 'name');
        $legal = $this->text($row, 'customer_name');

        if ($external === null || $legal === null) {
            return;
        }

        $address = $this->plain($this->text($row, 'primary_address'));
        $factory = $this->plain($this->text($row, 'ic_factory_address'));
        $since = $this->text($row, 'ic_date_onboarded') ?? substr((string) ($row['creation'] ?? ''), 0, 10);
        $customer = Customer::query()->updateOrCreate(
            ['external_id' => $external],
            [
                'code' => $this->code($external, Customer::class),
                'legal_name' => $legal,
                'brand_name' => $legal,
                'gstin' => $this->text($row, 'ic_gst_number') ?? $this->text($row, 'gstin'),
                'pan' => $this->text($row, 'tax_id'),
                'industry' => $this->text($row, 'industry'),
                'address_line' => $address !== null ? Str::limit($address, 240, '') : null,
                'state' => $this->text($row, 'ic_state'),
                'website' => $this->text($row, 'ic_website_link') ?? $this->text($row, 'website'),
                'status' => ($row['disabled'] ?? 0) ? 'dormant' : 'active',
                'since' => preg_match('/^\d{4}-\d{2}-\d{2}$/', $since) === 1 ? $since : null,
                'company_size' => $this->text($row, 'ic_company_size'),
                'country' => $this->text($row, 'ic_country'),
                'factory_address' => $factory,
                'notes' => $this->text($row, 'territory'),
            ],
        );

        DriveLibrary::seedFolders($customer);
        $email = $this->text($row, 'email_id');
        $phone = $this->text($row, 'mobile_no');

        if (($email !== null || $phone !== null) && ! $customer->contacts()->exists()) {
            CustomerContact::query()->create([
                'customer_id' => $customer->id,
                'name' => $legal,
                'email' => $email,
                'phone' => $phone,
                'role' => 'Primary contact',
                'is_primary' => true,
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function lead(array $row): void
    {
        $external = $this->text($row, 'name');
        $company = $this->text($row, 'company_name') ?? $this->text($row, 'lead_name');

        if ($external === null || $company === null) {
            return;
        }

        $contact = $this->text($row, 'lead_name')
            ?? trim(($this->text($row, 'first_name') ?? '').' '.($this->text($row, 'last_name') ?? ''));
        $pipeline = $this->text($row, 'ic_pipeline_stage');
        $status = $this->text($row, 'status');
        $followUp = $this->text($row, 'ic_next_contact_date');
        $followUp = is_string($followUp) && preg_match('/^\d{4}-\d{2}-\d{2}/', $followUp) === 1
            ? substr($followUp, 0, 10)
            : null;
        $websiteId = $this->text($row, 'ic_website_lead_id');

        if ($websiteId !== null && Lead::query()->where('website_lead_id', $websiteId)->where('external_id', '!=', $external)->exists()) {
            $websiteId = null;
        }

        Lead::query()->updateOrCreate(
            ['external_id' => $external],
            [
                'company' => $company,
                'contact_name' => $contact !== '' ? $contact : $company,
                'email' => $this->text($row, 'email_id'),
                'phone' => $this->text($row, 'mobile_no') ?? $this->text($row, 'phone'),
                'whatsapp' => $this->text($row, 'whatsapp_no'),
                'job_title' => $this->text($row, 'job_title'),
                'source' => $websiteId !== null ? 'website' : $this->source($this->text($row, 'ic_lead_source_detail')),
                'source_detail' => $this->text($row, 'ic_lead_source_detail'),
                'stage' => $this->stage($status, $pipeline),
                'pipeline_stage' => $pipeline,
                'estimated_value' => $this->number($row, 'ic_estimated_value'),
                'next_follow_up' => $followUp,
                'city' => $this->text($row, 'city'),
                'product_interest' => $this->text($row, 'ic_project_type') ?? $this->text($row, 'request_type'),
                'project_type' => $this->text($row, 'ic_project_type'),
                'request_category' => $this->text($row, 'ic_request_category'),
                'website_lead_id' => $websiteId,
                'notes' => $this->plain($this->text($row, 'ic_call_remarks')),
            ],
        );
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function laboratory(array $row): void
    {
        $external = $this->text($row, 'external_id');
        $name = $this->text($row, 'name');

        if ($external === null || $name === null) {
            return;
        }

        $code = $this->text($row, 'initials') ?? Str::upper(Str::limit(Str::slug($name, ''), 8, ''));
        $code = $code !== '' ? Str::upper(Str::limit($code, 12, '')) : 'LAB';

        if (Lab::query()->where('code', $code)->where('name', '!=', $name)->exists()) {
            $code = Str::upper(Str::limit($code.'-'.substr(md5($external), 0, 3), 12, ''));
        }

        $lab = Lab::query()->updateOrCreate(
            ['code' => $code],
            [
                'name' => $name,
                'city' => $this->text($row, 'city') ?? $this->text($row, 'state') ?? 'India',
                'nabl_number' => null,
                'scope_summary' => $this->text($row, 'scope_summary') ?? $this->text($row, 'accreditation'),
                'contact_name' => $this->text($row, 'contact_person'),
                'email' => $this->text($row, 'email'),
                'phone' => $this->text($row, 'phone'),
                'active' => true,
            ],
        );

        foreach ($this->listOfRows($row['scopes'] ?? []) as $scope) {
            $standardName = $this->text($scope, 'standard') ?? $this->text($scope, 'test_name');
            $title = $this->text($scope, 'test_name') ?? $standardName;

            if ($standardName === null || $title === null) {
                continue;
            }

            $standard = Standard::query()->firstOrCreate(
                ['code' => Str::limit($standardName, 80, '')],
                [
                    'title' => Str::limit($title, 180, ''),
                    'family' => $this->text($scope, 'category') ?? 'Laboratory',
                    'scheme' => 'Imported',
                ],
            );
            $price = $this->number($scope, 'selling_price') > 0
                ? $this->number($scope, 'selling_price')
                : $this->number($scope, 'purchase_price');

            LabPrice::query()->updateOrCreate(
                ['lab_id' => $lab->id, 'standard_id' => $standard->id],
                [
                    'price' => number_format($price, 2, '.', ''),
                    'tat_days' => 10,
                    'sample_note' => $this->text($scope, 'description'),
                    'accredited' => true,
                ],
            );
        }
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function rows(string $file): array
    {
        $path = database_path('data/instacertify/'.$file);

        if (! is_file($path)) {
            return [];
        }

        $decoded = json_decode((string) file_get_contents($path), true);

        if (! is_array($decoded)) {
            return [];
        }

        $rows = [];

        foreach ($decoded as $row) {
            if (is_array($row)) {
                $rows[] = $row;
            }
        }

        return $rows;
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function text(array $row, string $key): ?string
    {
        $value = $row[$key] ?? null;

        if (! is_string($value) && ! is_numeric($value)) {
            return null;
        }

        $text = trim((string) $value);

        return $text === '' ? null : $text;
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function number(array $row, string $key): float
    {
        $value = $row[$key] ?? 0;

        return is_numeric($value) ? (float) $value : 0.0;
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function int(array $row, string $key): ?int
    {
        $value = $row[$key] ?? null;

        return is_numeric($value) ? (int) $value : null;
    }

    /**
     * @return array<string, string>
     */
    private function mapOfStrings(mixed $value): array
    {
        if (! is_array($value)) {
            return [];
        }

        $map = [];

        foreach ($value as $key => $item) {
            if (is_string($key) && is_string($item) && trim($item) !== '') {
                $map[$key] = $item;
            }
        }

        return $map;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function listOfRows(mixed $value): array
    {
        if (! is_array($value)) {
            return [];
        }

        $rows = [];

        foreach ($value as $row) {
            if (is_array($row)) {
                $rows[] = $row;
            }
        }

        return $rows;
    }

    private function kind(?string $kind): string
    {
        return in_array($kind, ['consulting', 'testing', 'renewal', 'other'], true) ? $kind : 'other';
    }

    private function source(?string $detail): string
    {
        $value = Str::lower($detail ?? '');

        if (str_contains($value, 'website')) {
            return 'website';
        }

        if (str_contains($value, 'referr')) {
            return 'referral';
        }

        if (str_contains($value, 'exhib') || str_contains($value, 'fair')) {
            return 'exhibition';
        }

        return 'inbound';
    }

    private function stage(?string $status, ?string $pipeline): string
    {
        if ($status === 'Converted') {
            return 'won';
        }

        return match ($pipeline) {
            'Requirement Analysis' => 'scoping',
            'Technical Review' => 'qualified',
            'Quote', 'Negotiation' => 'quoted',
            default => 'new',
        };
    }

    private function plain(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $text = html_entity_decode(strip_tags(str_replace(['<br>', '<br/>', '<br />'], "\n", $value)), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $text = trim(preg_replace("/[ \t]+/", ' ', $text) ?? $text);

        return $text === '' ? null : $text;
    }

    /**
     * @param  class-string<Customer>  $model
     */
    private function code(string $external, string $model): string
    {
        $existing = $model::query()->where('external_id', $external)->value('code');

        if (is_string($existing) && $existing !== '') {
            return $existing;
        }

        $base = Str::upper(Str::limit(Str::slug($external, '-'), 24, ''));
        $base = $base !== '' ? $base : 'IC-CUSTOMER';
        $code = $base;
        $suffix = 2;

        while ($model::query()->where('code', $code)->exists()) {
            $code = Str::limit($base, 20, '').'-'.$suffix;
            $suffix++;
        }

        return $code;
    }
}
