<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $company
 * @property string $contact_name
 * @property string|null $email
 * @property string|null $phone
 * @property string $source
 * @property string $stage
 * @property string $estimated_value
 * @property int|null $owner_id
 * @property int|null $customer_id
 * @property Carbon|null $next_follow_up
 * @property string|null $city
 * @property string|null $country
 * @property string|null $product_interest
 * @property string|null $notes
 * @property string|null $lost_reason
 * @property string|null $external_id
 * @property string|null $website_lead_id
 * @property string|null $renewal_key
 * @property string|null $source_detail
 * @property string|null $request_category
 * @property string|null $project_type
 * @property string|null $pipeline_stage
 * @property string|null $whatsapp
 * @property string|null $job_title
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Lead extends Model
{
    protected $fillable = [
        'company', 'contact_name', 'email', 'phone', 'source', 'stage', 'estimated_value',
        'owner_id', 'customer_id', 'next_follow_up', 'city', 'country', 'product_interest', 'notes', 'lost_reason',
        'external_id', 'website_lead_id', 'renewal_key', 'source_detail', 'request_category', 'project_type',
        'pipeline_stage', 'whatsapp', 'job_title',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'estimated_value' => 'decimal:2',
            'next_follow_up' => 'date',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    /**
     * @return BelongsTo<Customer, $this>
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /**
     * @return HasMany<LeadActivity, $this>
     */
    public function activities(): HasMany
    {
        return $this->hasMany(LeadActivity::class);
    }

    /**
     * @return HasMany<Quotation, $this>
     */
    public function quotations(): HasMany
    {
        return $this->hasMany(Quotation::class);
    }
}
