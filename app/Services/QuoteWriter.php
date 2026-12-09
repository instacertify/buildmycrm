<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Lead;
use App\Models\LeadActivity;
use App\Models\Project;
use App\Models\Quotation;
use App\Models\User;
use App\Support\Catalog;
use App\Support\DriveLibrary;
use App\Support\IndianGst;
use App\Support\QuoteMath;
use App\Support\Sequences;
use App\Support\WeeklyRates;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class QuoteWriter
{
    public function __construct(private CustomerAlignment $alignment, private WeeklyRates $rates) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function save(?Quotation $quotation, array $data, User $user): Quotation
    {
        $rows = [];

        if (isset($data['items']) && is_array($data['items'])) {
            foreach ($data['items'] as $item) {
                if (is_array($item)) {
                    $rows[] = $item;
                }
            }
        }

        $math = QuoteMath::summarize($rows, Catalog::taxRate());
        $customerId = $data['customer_id'] ?? null;
        $customer = is_numeric($customerId) ? Customer::query()->find((int) $customerId) : null;
        $projectId = $this->nullableInt($data['project_id'] ?? null);
        $leadId = $this->nullableInt($data['lead_id'] ?? null);

        if ($projectId !== null && $customer instanceof Customer) {
            $project = Project::query()->find($projectId);

            if (! $project instanceof Project || $project->customer_id !== $customer->id) {
                throw ValidationException::withMessages([
                    'project_id' => 'The project has to belong to this customer.',
                ]);
            }
        }

        $previousCustomerId = $quotation?->customer_id;
        $number = $quotation?->number;
        $isNew = $quotation === null;
        $gst = IndianGst::columns(
            $math['subtotal'],
            $customer instanceof Customer ? $customer->state : null,
            $customer instanceof Customer ? $customer->gstin : null,
        );
        $sections = $this->cleanSections($data['sections'] ?? null);
        $currency = strtoupper(is_string($data['currency'] ?? null) && $data['currency'] !== '' ? $data['currency'] : 'INR');

        if (! array_key_exists($currency, $this->rates->currencies())) {
            throw ValidationException::withMessages([
                'currency' => 'Choose a supported currency.',
            ]);
        }

        $exchange = $this->rates->rate($currency);

        if ($exchange === null) {
            throw ValidationException::withMessages([
                'currency' => 'The admin has not set this week\'s '.$currency.' rate yet.',
            ]);
        }

        $saved = DB::transaction(function () use ($quotation, $data, $user, $math, $gst, $projectId, $leadId, $sections, $currency, $exchange): Quotation {
            $quotation ??= new Quotation([
                'number' => Sequences::next('Q', Quotation::class, 'number', true),
                'owner_id' => $user->id,
            ]);

            $services = $this->services($data['services'] ?? null);
            $quotation->fill([
                'customer_id' => $data['customer_id'],
                'project_id' => $projectId,
                'quotation_template_id' => $this->nullableInt($data['quotation_template_id'] ?? null),
                'lead_id' => $leadId,
                'work_category_id' => $this->nullableInt($data['work_category_id'] ?? null),
                'status' => $data['status'],
                'issue_date' => $data['issue_date'],
                'valid_until' => $data['valid_until'],
                'subject' => $data['subject'],
                'service_name' => $services === null
                    ? $this->nullableString($data['service_name'] ?? null)
                    : $this->sectionSummary($services),
                'certification_type' => $services === null
                    ? $this->nullableString($data['certification_type'] ?? null)
                    : $this->nameSummary($services),
                'quoted_services' => $services,
                'timeline' => $this->nullableString($data['timeline'] ?? null),
                'sections' => $sections,
                'notes' => $data['notes'] ?? null,
                'terms' => ($data['terms'] ?? '') !== '' ? $data['terms'] : Catalog::terms(),
                'subtotal' => $math['subtotal'],
                'tax_rate' => $math['tax_rate'],
                'currency' => $currency,
                'exchange_rate' => $exchange,
                ...$gst,
            ]);

            if ($quotation->owner_id === null) {
                $quotation->owner_id = $user->id;
            }

            $quotation->save();
            $quotation->items()->delete();

            foreach ($math['items'] as $index => $item) {
                $quotation->items()->create([
                    'standard_id' => $this->nullableInt($item['standard_id'] ?? null),
                    'lab_id' => $this->nullableInt($item['lab_id'] ?? null),
                    'description' => (string) ($item['description'] ?? 'Service'),
                    'sac' => IndianGst::sac(),
                    'destination' => $this->nullableString($item['destination'] ?? null) ?? 'Payable to Instacertify',
                    'category' => $this->nullableString($item['category'] ?? null) ?? 'cost',
                    'qty' => $item['qty'],
                    'unit_price' => $item['unit_price'],
                    'amount' => $item['amount'],
                    'tat_days' => (int) ($item['tat_days'] ?? 0),
                    'sort' => $index,
                ]);
            }

            return $quotation->load(['items.standard', 'items.lab', 'customer', 'owner']);
        });

        if ($isNew && $leadId !== null) {
            $lead = Lead::query()->find($leadId);

            if ($lead instanceof Lead) {
                if (in_array($lead->stage, ['new', 'qualified', 'scoping'], true)) {
                    $lead->update(['stage' => 'quoted']);
                }

                LeadActivity::query()->create([
                    'lead_id' => $lead->id,
                    'user_id' => $user->id,
                    'type' => 'stage',
                    'body' => 'Quotation '.$saved->number.' drafted for '.$saved->subject.'.',
                ]);
            }
        }

        if (is_int($previousCustomerId) && $previousCustomerId !== $saved->customer_id) {
            $previous = Customer::query()->find($previousCustomerId);

            if ($previous instanceof Customer) {
                DriveLibrary::release($previous, 'Quotations', $number.'.pdf');
            }
        }

        $this->alignment->fileQuotation($saved, $user->id);

        return $saved;
    }

    /**
     * @return list<array{section: string, name: string}>|null
     */
    private function services(mixed $value): ?array
    {
        if (! is_array($value)) {
            return null;
        }

        $clean = [];

        foreach ($value as $row) {
            if (! is_array($row)) {
                continue;
            }

            $section = $row['section'] ?? null;
            $name = $row['name'] ?? null;

            if (! is_string($section) || ! in_array($section, ['testing', 'consulting', 'renewal', 'other'], true)) {
                continue;
            }

            if (! is_string($name) || trim($name) === '') {
                continue;
            }

            $clean[] = [
                'section' => $section,
                'name' => mb_substr(trim($name), 0, 80),
            ];
        }

        return $clean === [] ? null : $clean;
    }

    /**
     * @param  list<array{section: string, name: string}>  $services
     */
    private function sectionSummary(array $services): string
    {
        $labels = [
            'testing' => 'Testing',
            'consulting' => 'Consulting',
            'renewal' => 'Renewal',
            'other' => 'Something else',
        ];
        $names = [];

        foreach ($services as $service) {
            $label = $labels[$service['section']] ?? 'Something else';

            if (! in_array($label, $names, true)) {
                $names[] = $label;
            }
        }

        return mb_substr(implode(', ', $names), 0, 180);
    }

    /**
     * @param  list<array{section: string, name: string}>  $services
     */
    private function nameSummary(array $services): string
    {
        $names = [];

        foreach ($services as $service) {
            $names[] = $service['name'];
        }

        return mb_substr(implode(', ', $names), 0, 80);
    }

    private function nullableInt(mixed $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }

        return is_numeric($value) ? (int) $value : null;
    }

    private function nullableString(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed === '' ? null : $trimmed;
    }

    /**
     * @return array<string, string>|null
     */
    private function cleanSections(mixed $value): ?array
    {
        if (! is_array($value)) {
            return null;
        }

        $clean = [];

        foreach ($value as $key => $body) {
            if (! is_string($key) || ! is_string($body)) {
                continue;
            }

            $trimmed = trim($body);

            if ($trimmed !== '') {
                $clean[$key] = $trimmed;
            }
        }

        return $clean === [] ? null : $clean;
    }
}
