<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $kind
 * @property string $title
 * @property string|null $channel
 * @property string|null $url
 * @property string $status
 * @property Carbon $worked_on
 * @property string|null $notes
 */
class SeoEntry extends Model
{
    protected $fillable = [
        'user_id', 'kind', 'title', 'channel', 'url', 'status', 'worked_on', 'notes',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'worked_on' => 'date',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
