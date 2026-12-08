<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $code
 * @property int $customer_id
 * @property int|null $project_id
 * @property int|null $certification_id
 * @property string $title
 * @property string $status
 * @property string|null $category
 * @property Carbon|null $due_on
 * @property string|null $notes
 */
class DocumentRequest extends Model
{
    protected $fillable = [
        'code', 'customer_id', 'project_id', 'certification_id', 'title', 'status', 'category', 'due_on', 'notes',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'due_on' => 'date',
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
     * @return BelongsTo<Certification, $this>
     */
    public function certification(): BelongsTo
    {
        return $this->belongsTo(Certification::class);
    }

    /**
     * @return HasMany<DocumentRequestItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(DocumentRequestItem::class)->orderBy('sort');
    }
}
