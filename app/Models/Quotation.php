<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $number
 * @property int $customer_id
 * @property int|null $project_id
 * @property int|null $work_category_id
 * @property int|null $owner_id
 * @property string $status
 * @property Carbon $issue_date
 * @property Carbon $valid_until
 * @property string $subject
 * @property string|null $notes
 * @property string|null $terms
 * @property string $subtotal
 * @property string $tax_rate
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
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Quotation extends Model
{
    protected $fillable = [
        'number', 'customer_id', 'project_id', 'work_category_id', 'owner_id', 'status', 'issue_date', 'valid_until',
        'subject', 'notes', 'terms', 'subtotal', 'tax_rate', 'tax_amount', 'total',
        'place_of_supply', 'gst_code', 'supply_kind',
        'cgst_rate', 'sgst_rate', 'igst_rate', 'cgst_amount', 'sgst_amount', 'igst_amount',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'issue_date' => 'date',
            'valid_until' => 'date',
            'subtotal' => 'decimal:2',
            'tax_rate' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'cgst_rate' => 'decimal:2',
            'sgst_rate' => 'decimal:2',
            'igst_rate' => 'decimal:2',
            'cgst_amount' => 'decimal:2',
            'sgst_amount' => 'decimal:2',
            'igst_amount' => 'decimal:2',
            'total' => 'decimal:2',
        ];
    }

    /**
     * @return BelongsTo<Customer, $this>
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    /**
     * @return HasMany<QuotationItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(QuotationItem::class)->orderBy('sort');
    }

    /**
     * @return HasMany<Invoice, $this>
     */
    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }
}
