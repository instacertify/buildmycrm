<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $code
 * @property string $legal_name
 * @property string $brand_name
 * @property string|null $gstin
 * @property string|null $pan
 * @property string|null $industry
 * @property string|null $address_line
 * @property string|null $city
 * @property string|null $state
 * @property string|null $pin
 * @property string|null $website
 * @property string $status
 * @property int|null $owner_id
 * @property Carbon|null $since
 * @property string|null $notes
 * @property string|null $external_id
 * @property string|null $zoho_contact_id
 * @property string|null $company_size
 * @property string|null $country
 * @property string|null $factory_address
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Customer extends Model
{
    protected $fillable = [
        'code', 'legal_name', 'brand_name', 'gstin', 'pan', 'industry', 'address_line',
        'city', 'state', 'pin', 'website', 'status', 'owner_id', 'since', 'notes',
        'external_id', 'zoho_contact_id', 'company_size', 'country', 'factory_address',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'since' => 'date',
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
     * @return HasMany<CustomerContact, $this>
     */
    public function contacts(): HasMany
    {
        return $this->hasMany(CustomerContact::class);
    }

    /**
     * @return HasMany<DriveNode, $this>
     */
    public function driveNodes(): HasMany
    {
        return $this->hasMany(DriveNode::class);
    }

    /**
     * @return HasMany<Project, $this>
     */
    public function projects(): HasMany
    {
        return $this->hasMany(Project::class);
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
     * @return HasMany<Quotation, $this>
     */
    public function quotations(): HasMany
    {
        return $this->hasMany(Quotation::class);
    }

    /**
     * @return HasMany<Invoice, $this>
     */
    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    /**
     * @return HasMany<Payment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /**
     * @return HasMany<Activity, $this>
     */
    public function activities(): HasMany
    {
        return $this->hasMany(Activity::class);
    }

    /**
     * @return HasMany<Lead, $this>
     */
    public function leads(): HasMany
    {
        return $this->hasMany(Lead::class);
    }

    /**
     * @return HasMany<Sample, $this>
     */
    public function samples(): HasMany
    {
        return $this->hasMany(Sample::class);
    }

    /**
     * @return HasMany<DocumentRequest, $this>
     */
    public function documentRequests(): HasMany
    {
        return $this->hasMany(DocumentRequest::class);
    }
}
