<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $code
 * @property int $customer_id
 * @property int|null $project_id
 * @property string $scheme
 * @property string|null $subtype
 * @property string $product
 * @property string|null $application_no
 * @property string $stage
 * @property string|null $authority
 * @property Carbon|null $filed_on
 * @property Carbon|null $granted_on
 * @property Carbon|null $expires_on
 * @property int|null $owner_id
 * @property string $fee
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Certification extends Model
{
    protected $fillable = [
        'code', 'customer_id', 'project_id', 'scheme', 'subtype', 'product', 'application_no',
        'stage', 'authority', 'filed_on', 'granted_on', 'expires_on', 'owner_id', 'fee', 'notes',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'filed_on' => 'date',
            'granted_on' => 'date',
            'expires_on' => 'date',
            'fee' => 'decimal:2',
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
     * @return HasMany<CertificationStep, $this>
     */
    public function steps(): HasMany
    {
        return $this->hasMany(CertificationStep::class)->orderBy('sort');
    }

    /**
     * @return HasOne<DocumentRequest, $this>
     */
    public function documentRequest(): HasOne
    {
        return $this->hasOne(DocumentRequest::class);
    }
}
