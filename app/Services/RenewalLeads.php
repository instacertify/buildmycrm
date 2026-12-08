<?php

namespace App\Services;

use App\Models\CustomerContact;
use App\Models\Lead;
use App\Models\Project;
use App\Support\ActivityLogger;
use Carbon\CarbonInterface;

class RenewalLeads
{
    public function openDue(): int
    {
        $opened = 0;
        $horizon = today()->addMonth()->toDateString();

        Project::query()
            ->with(['customer.contacts', 'owner'])
            ->where('status', 'delivered')
            ->where('requires_renewal', true)
            ->whereNotNull('renewal_on')
            ->whereDate('renewal_on', '<=', $horizon)
            ->orderBy('id')
            ->each(function (Project $project) use (&$opened): void {
                if ($this->open($project)) {
                    $opened++;
                }
            });

        return $opened;
    }

    private function open(Project $project): bool
    {
        $due = $project->renewal_on;

        if (! $due instanceof CarbonInterface || $project->customer === null) {
            return false;
        }

        if ($project->renewal_opened_for?->toDateString() === $due->toDateString()) {
            return false;
        }

        $key = 'project-'.$project->id.'-'.$due->toDateString();
        $contact = $project->customer->contacts->first(fn (CustomerContact $person): bool => $person->is_primary)
            ?? $project->customer->contacts->first();
        $lead = Lead::query()->firstOrCreate(
            ['renewal_key' => $key],
            [
                'company' => $project->customer->brand_name,
                'contact_name' => $contact instanceof CustomerContact ? $contact->name : 'Primary contact',
                'email' => $contact instanceof CustomerContact ? $contact->email : null,
                'phone' => $contact instanceof CustomerContact ? $contact->phone : null,
                'source' => 'renewal',
                'stage' => 'new',
                'estimated_value' => 0,
                'owner_id' => $project->renewal_owner_id ?? $project->customer->owner_id ?? $project->owner_id,
                'customer_id' => $project->customer_id,
                'next_follow_up' => today()->toDateString(),
                'city' => $project->customer->city,
                'product_interest' => $project->name.' renewal',
                'notes' => 'Opened a month before the renewal of '.$project->code.', due '.$due->format('d M Y').'.',
                'source_detail' => $project->code,
            ],
        );

        $next = $due->copy()->addMonths(max(1, (int) $project->renewal_months));
        $continues = $project->renewal_until === null || $next->lte($project->renewal_until);
        $project->forceFill([
            'renewal_opened_for' => $due->toDateString(),
            'renewal_on' => $continues ? $next->toDateString() : $due->toDateString(),
        ])->save();

        if (! $lead->wasRecentlyCreated) {
            return false;
        }

        ActivityLogger::log(
            $project->customer_id,
            'lead',
            'Renewal lead opened for '.$project->code.', due '.$due->format('d M Y').'.',
            $lead,
        );

        return true;
    }
}
