<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $title
 * @property string $slug
 * @property string $category
 * @property string $summary
 * @property string $body
 * @property int|null $author_id
 * @property bool $pinned
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class KnowledgeArticle extends Model
{
    protected $fillable = ['title', 'slug', 'category', 'summary', 'body', 'author_id', 'pinned'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'pinned' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }
}
