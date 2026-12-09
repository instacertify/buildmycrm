<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $customer_id
 * @property string $code
 * @property string $name
 * @property string|null $summary
 * @property string $status
 * @property string $priority
 * @property string $health
 * @property int|null $owner_id
 * @property int|null $work_category_id
 * @property Carbon|null $start_date
 * @property Carbon|null $target_date
 * @property Carbon|null $delivered_on
 * @property bool $requires_renewal
 * @property int $renewal_months
 * @property Carbon|null $renewal_on
 * @property Carbon|null $renewal_until
 * @property Carbon|null $renewal_opened_for
 * @property int|null $renewal_owner_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Project extends Model
{
    protected $fillable = [
        'customer_id', 'code', 'name', 'summary', 'status', 'priority', 'health',
        'owner_id', 'work_category_id', 'start_date', 'target_date', 'delivered_on', 'requires_renewal',
        'renewal_months', 'renewal_on', 'renewal_until', 'renewal_opened_for', 'renewal_owner_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'target_date' => 'date',
            'delivered_on' => 'date',
            'requires_renewal' => 'boolean',
            'renewal_months' => 'integer',
            'renewal_on' => 'date',
            'renewal_until' => 'date',
            'renewal_opened_for' => 'date',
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
     * @return BelongsTo<User, $this>
     */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function renewalOwner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'renewal_owner_id');
    }

    /**
     * @return HasMany<ProjectTask, $this>
     */
    public function tasks(): HasMany
    {
        return $this->hasMany(ProjectTask::class);
    }

    /**
     * @return BelongsTo<WorkCategory, $this>
     */
    public function workCategory(): BelongsTo
    {
        return $this->belongsTo(WorkCategory::class);
    }

    /**
     * @return HasMany<ProjectTimeEntry, $this>
     */
    public function timeEntries(): HasMany
    {
        return $this->hasMany(ProjectTimeEntry::class);
    }

    /**
     * @return HasMany<Quotation, $this>
     */
    public function quotations(): HasMany
    {
        return $this->hasMany(Quotation::class);
    }

    /**
     * @return HasMany<TestOrder, $this>
     */
    public function testOrders(): HasMany
    {
        return $this->hasMany(TestOrder::class);
    }

    /**
     * @return HasMany<Certification, $this>
     */
    public function certifications(): HasMany
    {
        return $this->hasMany(Certification::class);
    }

    /**
     * @return HasMany<DocumentRequest, $this>
     */
    public function documentRequests(): HasMany
    {
        return $this->hasMany(DocumentRequest::class);
    }

    /**
     * @return HasMany<ProjectPart, $this>
     */
    public function parts(): HasMany
    {
        return $this->hasMany(ProjectPart::class);
    }

    /**
     * @return HasMany<Sample, $this>
     */
    public function samples(): HasMany
    {
        return $this->hasMany(Sample::class);
    }
}
