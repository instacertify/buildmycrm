<?php

namespace App\Support;

use App\Models\Activity;
use Illuminate\Database\Eloquent\Model;

class ActivityLogger
{
    public static function log(?int $customerId, string $kind, string $body, ?Model $subject = null): void
    {
        $userId = auth()->id();
        $subjectId = $subject?->getKey();

        Activity::query()->create([
            'customer_id' => $customerId,
            'user_id' => is_numeric($userId) ? (int) $userId : null,
            'subject_type' => $subject?->getMorphClass(),
            'subject_id' => is_numeric($subjectId) ? (int) $subjectId : null,
            'kind' => $kind,
            'body' => $body,
        ]);
    }
}
