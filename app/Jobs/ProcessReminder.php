<?php

namespace App\Jobs;

use App\Models\Reminder;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Cache;

class ProcessReminder implements ShouldQueue
{
    use Queueable;

    public function __construct(public int $reminderId) {}

    public function handle(): void
    {
        $reminder = Reminder::query()->find($this->reminderId);

        if (! $reminder instanceof Reminder || $reminder->dispatched_at !== null) {
            return;
        }

        Cache::put('meridian:last-reminder', $reminder->id, now()->addHour());
        $reminder->forceFill(['dispatched_at' => now()])->save();
    }
}
