<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $lab_id
 * @property int $standard_id
 * @property string $price
 * @property int $tat_days
 * @property string|null $sample_note
 * @property bool $accredited
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class LabPrice extends Model
{
    protected $fillable = ['lab_id', 'standard_id', 'price', 'tat_days', 'sample_note', 'accredited'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'tat_days' => 'integer',
            'accredited' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Lab, $this>
     */
    public function lab(): BelongsTo
    {
        return $this->belongsTo(Lab::class);
    }

    /**
     * @return BelongsTo<Standard, $this>
     */
    public function standard(): BelongsTo
    {
        return $this->belongsTo(Standard::class);
    }
}
