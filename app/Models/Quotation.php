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
 * @property int|null $quotation_template_id
 * @property int|null $lead_id
 * @property int|null $work_category_id
 * @property int|null $owner_id
 * @property string $status
 * @property Carbon $issue_date
 * @property Carbon $valid_until
 * @property string $subject
 * @property string|null $service_name
 * @property string|null $certification_type
 * @property list<array{section: string, name: string}>|null $quoted_services
 * @property string|null $timeline
 * @property array<string, string>|null $sections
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
 * @property string $currency
 * @property string $exchange_rate
 * @property string|null $share_token
 * @property Carbon|null $shared_at
 * @property Carbon|null $decided_at
 * @property string|null $decision_note
 * @property string|null $zoho_estimate_id
 * @property string|null $zoho_estimate_number
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Quotation extends Model
{
    protected $fillable = [
        'number', 'customer_id', 'project_id', 'quotation_template_id', 'lead_id', 'work_category_id', 'owner_id', 'status', 'issue_date', 'valid_until',
        'subject', 'service_name', 'certification_type', 'quoted_services', 'timeline', 'sections', 'notes', 'terms', 'subtotal', 'tax_rate', 'tax_amount', 'total',
        'currency', 'exchange_rate',
        'place_of_supply', 'gst_code', 'supply_kind',
        'cgst_rate', 'sgst_rate', 'igst_rate', 'cgst_amount', 'sgst_amount', 'igst_amount',
        'share_token', 'shared_at', 'decided_at', 'decision_note',
        'zoho_estimate_id', 'zoho_estimate_number',
    ];

    /**
     * The share token is the customer's private link. It is not part of the desk payload.
     *
     * @var list<string>
     */
    protected $hidden = ['share_token'];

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
            'exchange_rate' => 'decimal:4',
            'sections' => 'array',
            'quoted_services' => 'array',
            'shared_at' => 'datetime',
            'decided_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<QuotationTemplate, $this>
     */
    public function template(): BelongsTo
    {
        return $this->belongsTo(QuotationTemplate::class, 'quotation_template_id');
    }

    /**
     * @return BelongsTo<Lead, $this>
     */
    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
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
