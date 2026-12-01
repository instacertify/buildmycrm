<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $user_id
 * @property string $reminder_key
 * @property string $title
 * @property string|null $body
 * @property string $kind
 * @property Carbon $due_on
 * @property string|null $href
 * @property Carbon|null $dispatched_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Reminder extends Model
{
    protected $fillable = ['user_id', 'reminder_key', 'title', 'body', 'kind', 'due_on', 'href', 'dispatched_at'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'due_on' => 'date',
            'dispatched_at' => 'datetime',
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
