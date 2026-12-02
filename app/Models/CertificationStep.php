<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $certification_id
 * @property string $title
 * @property string $stage_key
 * @property bool $done
 * @property Carbon|null $due_on
 * @property int $sort
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class CertificationStep extends Model
{
    protected $fillable = ['certification_id', 'title', 'stage_key', 'done', 'due_on', 'sort'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'done' => 'boolean',
            'due_on' => 'date',
            'sort' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Certification, $this>
     */
    public function certification(): BelongsTo
    {
        return $this->belongsTo(Certification::class);
    }
}
