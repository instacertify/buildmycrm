<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property Carbon $entry_date
 * @property string $voucher
 * @property string $reference
 * @property string $narration
 * @property int|null $invoice_id
 * @property int|null $payment_id
 */
class JournalEntry extends Model
{
    protected $fillable = [
        'entry_date', 'voucher', 'reference', 'narration', 'invoice_id', 'payment_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'entry_date' => 'date',
        ];
    }

    /**
     * @return HasMany<JournalLine, $this>
     */
    public function lines(): HasMany
    {
        return $this->hasMany(JournalLine::class);
    }
}
