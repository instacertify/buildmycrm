<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $code
 * @property string|null $trf_number
 * @property int|null $test_order_id
 * @property int $customer_id
 * @property int|null $project_id
 * @property int|null $lab_id
 * @property string $status
 * @property string $description
 * @property string $condition
 * @property string $quantity
 * @property string|null $location
 * @property Carbon|null $received_on
 * @property Carbon|null $dispatch_on
 * @property Carbon|null $expected_on
 * @property string|null $courier
 * @property string|null $awb
 * @property string|null $remarks
 */
class Sample extends Model
{
    protected $fillable = [
        'code', 'trf_number', 'customer_id', 'project_id', 'test_order_id', 'lab_id', 'status', 'description', 'condition',
        'quantity', 'location', 'received_on', 'dispatch_on', 'expected_on', 'courier', 'awb', 'remarks',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'quantity' => 'decimal:2',
            'received_on' => 'date',
            'dispatch_on' => 'date',
            'expected_on' => 'date',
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
     * @return BelongsTo<TestOrder, $this>
     */
    public function testOrder(): BelongsTo
    {
        return $this->belongsTo(TestOrder::class);
    }

    /**
     * @return BelongsTo<Lab, $this>
     */
    public function lab(): BelongsTo
    {
        return $this->belongsTo(Lab::class);
    }

    /**
     * @return HasMany<SampleMovement, $this>
     */
    public function movements(): HasMany
    {
        return $this->hasMany(SampleMovement::class)->latest();
    }
}
