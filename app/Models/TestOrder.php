<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $code
 * @property int $customer_id
 * @property int|null $project_id
 * @property int $standard_id
 * @property int $lab_id
 * @property string $status
 * @property string|null $sample_code
 * @property string $sample_condition
 * @property string $quoted_price
 * @property string $lab_cost
 * @property Carbon|null $received_on
 * @property Carbon|null $due_on
 * @property Carbon|null $report_on
 * @property int|null $owner_id
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class TestOrder extends Model
{
    protected $fillable = [
        'code', 'customer_id', 'project_id', 'standard_id', 'lab_id', 'status', 'sample_code',
        'sample_condition', 'quoted_price', 'lab_cost', 'received_on', 'due_on', 'report_on', 'owner_id', 'notes',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'quoted_price' => 'decimal:2',
            'lab_cost' => 'decimal:2',
            'received_on' => 'date',
            'due_on' => 'date',
            'report_on' => 'date',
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

    /**
     * @return BelongsTo<User, $this>
     */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }
}
