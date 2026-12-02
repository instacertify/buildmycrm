<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $document_request_id
 * @property string $name
 * @property bool $required
 * @property bool $received
 * @property string|null $notes
 * @property int $sort
 */
class DocumentRequestItem extends Model
{
    protected $fillable = [
        'document_request_id', 'name', 'required', 'received', 'notes', 'sort',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'required' => 'boolean',
            'received' => 'boolean',
            'sort' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<DocumentRequest, $this>
     */
    public function request(): BelongsTo
    {
        return $this->belongsTo(DocumentRequest::class, 'document_request_id');
    }
}
