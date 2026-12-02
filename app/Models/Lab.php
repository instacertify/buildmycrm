<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string $code
 * @property string $city
 * @property string|null $nabl_number
 * @property string|null $scope_summary
 * @property string|null $contact_name
 * @property string|null $email
 * @property string|null $phone
 * @property bool $active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Lab extends Model
{
    protected $fillable = [
        'name', 'code', 'city', 'nabl_number', 'scope_summary', 'contact_name', 'email', 'phone', 'active',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'active' => 'boolean',
        ];
    }

    /**
     * @return HasMany<LabPrice, $this>
     */
    public function prices(): HasMany
    {
        return $this->hasMany(LabPrice::class);
    }

    /**
     * @return HasMany<TestOrder, $this>
     */
    public function testOrders(): HasMany
    {
        return $this->hasMany(TestOrder::class);
    }
}
