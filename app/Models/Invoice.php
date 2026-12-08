<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $number
 * @property string $kind
 * @property string|null $zoho_invoice_id
 * @property string|null $zoho_invoice_number
 * @property int $customer_id
 * @property int|null $quotation_id
 * @property string $status
 * @property Carbon $issue_date
 * @property Carbon|null $due_date
 * @property string $subtotal
 * @property string $tax_amount
 * @property string|null $place_of_supply
 * @property string|null $gst_code
 * @property string $supply_kind
 * @property string $cgst_rate
 * @property string $sgst_rate
 * @property string $igst_rate
 * @property string $cgst_amount
 * @property string $sgst_amount
 * @property string $igst_amount
 * @property string $total
 * @property string $amount_paid
 * @property string|null $notes
 * @property string $display_status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Invoice extends Model
{
    protected $fillable = [
        'number', 'kind', 'customer_id', 'quotation_id', 'status', 'issue_date', 'due_date',
        'zoho_invoice_id', 'zoho_invoice_number',
        'subtotal', 'tax_amount', 'total', 'amount_paid', 'notes',
        'place_of_supply', 'gst_code', 'supply_kind',
        'cgst_rate', 'sgst_rate', 'igst_rate', 'cgst_amount', 'sgst_amount', 'igst_amount',
    ];

    protected $appends = ['display_status'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'issue_date' => 'date',
            'due_date' => 'date',
            'subtotal' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'cgst_rate' => 'decimal:2',
            'sgst_rate' => 'decimal:2',
            'igst_rate' => 'decimal:2',
            'cgst_amount' => 'decimal:2',
            'sgst_amount' => 'decimal:2',
            'igst_amount' => 'decimal:2',
            'total' => 'decimal:2',
            'amount_paid' => 'decimal:2',
        ];
    }

    /**
     * @return Attribute<string, never>
     */
    protected function displayStatus(): Attribute
    {
        return Attribute::get(function (): string {
            if (in_array($this->status, ['void', 'draft'], true)) {
                return $this->status;
            }

            $unpaid = (float) $this->amount_paid + 0.009 < (float) $this->total;

            if (! $unpaid) {
                return 'paid';
            }

            if ($this->due_date !== null && $this->due_date->lt(today())) {
                return 'overdue';
            }

            return $this->status;
        });
    }

    public function refreshSettlement(): void
    {
        $paid = (float) $this->amount_paid;
        $total = (float) $this->total;

        if ($this->status === 'void') {
            return;
        }

        if ($paid <= 0) {
            $this->status = 'issued';
        } elseif ($paid + 0.009 < $total) {
            $this->status = 'partial';
        } else {
            $this->status = 'paid';
        }

        $this->save();
    }

    /**
     * @return BelongsTo<Customer, $this>
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /**
     * @return BelongsTo<Quotation, $this>
     */
    public function quotation(): BelongsTo
    {
        return $this->belongsTo(Quotation::class);
    }

    /**
     * @return HasMany<InvoiceItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(InvoiceItem::class)->orderBy('sort');
    }

    /**
     * @return HasMany<Payment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }
}
