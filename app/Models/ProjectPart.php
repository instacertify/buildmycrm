<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $project_id
 * @property string $kind
 * @property string $title
 * @property string $status
 * @property string|null $notes
 * @property Carbon|null $due_on
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class ProjectPart extends Model
{
    protected $fillable = [
        'project_id', 'kind', 'title', 'status', 'notes', 'due_on',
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
     * @return array<string, string>
     */
    public static function kinds(): array
    {
        return [
            'testing' => 'Testing',
            'certification' => 'Certification',
            'renewal' => 'Renewal',
            'amc' => 'AMC',
            'other' => 'Other',
        ];
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
