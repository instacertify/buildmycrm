<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $quotation_id
 * @property int|null $standard_id
 * @property int|null $lab_id
 * @property string $description
 * @property string $sac
 * @property string|null $destination
 * @property string|null $category
 * @property string $qty
 * @property string $unit_price
 * @property string $amount
 * @property int $tat_days
 * @property int $sort
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class QuotationItem extends Model
{
    protected $fillable = [
        'quotation_id', 'standard_id', 'lab_id', 'description', 'sac', 'destination', 'category', 'qty', 'unit_price', 'amount', 'tat_days', 'sort',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'qty' => 'decimal:2',
            'unit_price' => 'decimal:2',
            'amount' => 'decimal:2',
            'tat_days' => 'integer',
            'sort' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Quotation, $this>
     */
    public function quotation(): BelongsTo
    {
        return $this->belongsTo(Quotation::class);
    }

    /**
     * @return BelongsTo<Standard, $this>
     */
    public function standard(): BelongsTo
    {
        return $this->belongsTo(Standard::class);
    }

    /**
     * @return BelongsTo<Lab, $this>
     */
    public function lab(): BelongsTo
    {
        return $this->belongsTo(Lab::class);
    }
}
