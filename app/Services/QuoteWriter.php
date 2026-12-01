<?php

namespace App\Services;

use App\Models\Quotation;
use App\Models\User;
use App\Support\Catalog;
use App\Support\QuoteMath;
use App\Support\Sequences;
use Illuminate\Support\Facades\DB;

class QuoteWriter
{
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

        return DB::transaction(function () use ($quotation, $data, $user, $math): Quotation {
            $quotation ??= new Quotation([
                'number' => Sequences::next('Q', Quotation::class, 'number', true),
                'owner_id' => $user->id,
            ]);

            $quotation->fill([
                'customer_id' => $data['customer_id'],
                'project_id' => $this->nullableInt($data['project_id'] ?? null),
                'status' => $data['status'],
                'issue_date' => $data['issue_date'],
                'valid_until' => $data['valid_until'],
                'subject' => $data['subject'],
                'notes' => $data['notes'] ?? null,
                'terms' => ($data['terms'] ?? '') !== '' ? $data['terms'] : Catalog::terms(),
                'subtotal' => $math['subtotal'],
                'tax_rate' => $math['tax_rate'],
                'tax_amount' => $math['tax_amount'],
                'total' => $math['total'],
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
                    'qty' => $item['qty'],
                    'unit_price' => $item['unit_price'],
                    'amount' => $item['amount'],
                    'tat_days' => (int) ($item['tat_days'] ?? 0),
                    'sort' => $index,
                ]);
            }

            return $quotation->load(['items.standard', 'items.lab', 'customer', 'owner']);
        });
    }

    private function nullableInt(mixed $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }

        return is_numeric($value) ? (int) $value : null;
    }
}
