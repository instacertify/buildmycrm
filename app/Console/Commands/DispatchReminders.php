<?php

namespace App\Console\Commands;

use App\Jobs\ProcessReminder;
use App\Models\Certification;
use App\Models\Invoice;
use App\Models\Lead;
use App\Models\Reminder;
use App\Models\TestOrder;
use Illuminate\Console\Command;

class DispatchReminders extends Command
{
    protected $signature = 'meridian:dispatch-reminders';

    protected $description = 'Queue follow-ups, expiring certificates, overdue collections and tests that are due';

    public function handle(): int
    {
        $today = today()->toDateString();

        Lead::query()
            ->whereNotIn('stage', ['won', 'lost'])
            ->whereDate('next_follow_up', '<=', $today)
            ->each(function (Lead $lead) use ($today): void {
                $this->queue(
                    'lead-'.$lead->id.'-'.$today,
                    $lead->owner_id,
                    'Follow up with '.$lead->company,
                    $lead->product_interest,
                    'follow_up',
                    '/leads/'.$lead->id,
                );
            });

        Certification::query()
            ->whereNotNull('expires_on')
            ->whereDate('expires_on', '<=', today()->addDays(45)->toDateString())
            ->each(function (Certification $certification): void {
                $this->queue(
                    'cert-'.$certification->id.'-'.$certification->expires_on?->toDateString(),
                    $certification->owner_id,
                    $certification->scheme.' file '.$certification->code.' needs a renewal look',
                    $certification->product,
                    'certificate',
                    '/certifications/'.$certification->id,
                );
            });

        Invoice::query()
            ->whereNotIn('status', ['paid', 'void', 'draft'])
            ->whereDate('due_date', '<', $today)
            ->each(function (Invoice $invoice) use ($today): void {
                $balance = (float) $invoice->total - (float) $invoice->amount_paid;

                if ($balance <= 0.05) {
                    return;
                }

                $this->queue(
                    'invoice-'.$invoice->id.'-'.$today,
                    null,
                    'Collection overdue on '.$invoice->number,
                    'Balance still open on this invoice.',
                    'collection',
                    '/finance',
                );
            });

        TestOrder::query()
            ->whereNotIn('status', ['issued', 'closed'])
            ->whereDate('due_on', '<=', today()->addDays(3)->toDateString())
            ->each(function (TestOrder $order) use ($today): void {
                $this->queue(
                    'test-'.$order->id.'-'.$today,
                    $order->owner_id,
                    'Test '.$order->code.' is due',
                    $order->sample_code,
                    'testing',
                    '/testing',
                );
            });

        Reminder::query()->whereNull('dispatched_at')->each(function (Reminder $reminder): void {
            ProcessReminder::dispatch($reminder->id);
        });

        $this->info('Reminder sweep queued.');

        return self::SUCCESS;
    }

    private function queue(?string $key, ?int $userId, string $title, ?string $body, string $kind, string $href): void
    {
        if ($key === null) {
            return;
        }

        Reminder::query()->firstOrCreate(
            ['reminder_key' => $key],
            [
                'user_id' => $userId,
                'title' => $title,
                'body' => $body,
                'kind' => $kind,
                'due_on' => today(),
                'href' => $href,
            ],
        );
    }
}
