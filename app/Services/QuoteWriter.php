<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Project;
use App\Models\Quotation;
use App\Models\User;
use App\Support\Catalog;
use App\Support\DriveLibrary;
use App\Support\IndianGst;
use App\Support\QuoteMath;
use App\Support\Sequences;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class QuoteWriter
{
    public function __construct(private CustomerAlignment $alignment) {}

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
        $gst = IndianGst::columns(
            $math['subtotal'],
            $customer instanceof Customer ? $customer->state : null,
            $customer instanceof Customer ? $customer->gstin : null,
        );

        $saved = DB::transaction(function () use ($quotation, $data, $user, $math, $gst, $projectId): Quotation {
            $quotation ??= new Quotation([
                'number' => Sequences::next('Q', Quotation::class, 'number', true),
                'owner_id' => $user->id,
            ]);

            $quotation->fill([
                'customer_id' => $data['customer_id'],
                'project_id' => $projectId,
                'work_category_id' => $this->nullableInt($data['work_category_id'] ?? null),
                'status' => $data['status'],
                'issue_date' => $data['issue_date'],
                'valid_until' => $data['valid_until'],
                'subject' => $data['subject'],
                'notes' => $data['notes'] ?? null,
                'terms' => ($data['terms'] ?? '') !== '' ? $data['terms'] : Catalog::terms(),
                'subtotal' => $math['subtotal'],
                'tax_rate' => $math['tax_rate'],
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
                    'qty' => $item['qty'],
                    'unit_price' => $item['unit_price'],
                    'amount' => $item['amount'],
                    'tat_days' => (int) ($item['tat_days'] ?? 0),
                    'sort' => $index,
                ]);
            }

            return $quotation->load(['items.standard', 'items.lab', 'customer', 'owner']);
        });

        if (is_int($previousCustomerId) && $previousCustomerId !== $saved->customer_id) {
            $previous = Customer::query()->find($previousCustomerId);

            if ($previous instanceof Customer) {
                DriveLibrary::release($previous, 'Quotations', $number.'.pdf');
            }
        }

        $this->alignment->fileQuotation($saved, $user->id);

        return $saved;
    }

    private function nullableInt(mixed $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }

        return is_numeric($value) ? (int) $value : null;
    }
}
