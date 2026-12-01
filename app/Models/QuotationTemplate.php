<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $name
 * @property string $kind
 * @property string|null $family
 * @property string|null $service_name
 * @property string|null $certification_type
 * @property string|null $standard
 * @property string|null $timeline
 * @property int|null $validity_days
 * @property bool $active
 * @property bool $customized
 * @property array<string, string> $sections
 * @property list<array<string, mixed>> $cost_lines
 * @property list<array<string, mixed>> $test_lines
 */
class QuotationTemplate extends Model
{
    protected $fillable = [
        'external_id', 'name', 'kind', 'family', 'service_name', 'certification_type',
        'standard', 'timeline', 'validity_days', 'active', 'customized', 'sections', 'cost_lines', 'test_lines',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'validity_days' => 'integer',
            'active' => 'boolean',
            'customized' => 'boolean',
            'sections' => 'array',
            'cost_lines' => 'array',
            'test_lines' => 'array',
        ];
    }
}
