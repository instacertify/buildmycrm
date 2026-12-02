<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Certification;
use App\Models\Lead;
use App\Models\ProjectTask;
use App\Models\Sample;
use App\Models\Standard;
use App\Models\TestOrder;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CalendarController extends Controller
{
    use AuthorizesModules;

    public function index(Request $request): Response
    {
        $this->authorizeModule('team');
        $cursor = $request->string('month')->toString();
        $month = preg_match('/^\d{4}-\d{2}$/', $cursor) === 1
            ? Carbon::createFromFormat('Y-m', $cursor)?->startOfMonth()
            : null;
        $month ??= now()->startOfMonth();
        $start = $month->copy()->startOfMonth();
        $end = $month->copy()->endOfMonth();
        $events = [];
        $person = $request->integer('person');

        ProjectTask::query()
            ->with(['project:id,code,name', 'assignee:id,name'])
            ->whereBetween('due_date', [$start->toDateString(), $end->toDateString()])
            ->get()
            ->each(function (ProjectTask $task) use (&$events): void {
                $events[] = [
                    'date' => $task->due_date?->toDateString(),
                    'kind' => 'Task',
                    'title' => $task->title,
                    'meta' => $task->assignee_id === null ? $task->project->code : $task->assignee->name,
                    'href' => '/projects/'.$task->project_id,
                    'person_id' => $task->assignee_id,
                ];
            });

        Lead::query()
            ->whereBetween('next_follow_up', [$start->toDateString(), $end->toDateString()])
            ->whereNotIn('stage', ['won', 'lost'])
            ->get()
            ->each(function (Lead $lead) use (&$events): void {
                $events[] = [
                    'date' => $lead->next_follow_up?->toDateString(),
                    'kind' => 'Follow-up',
                    'title' => $lead->company,
                    'meta' => $lead->contact_name,
                    'href' => '/leads/'.$lead->id,
                    'person_id' => $lead->owner_id,
                ];
            });

        Sample::query()
            ->with('customer:id,brand_name')
            ->whereBetween('expected_on', [$start->toDateString(), $end->toDateString()])
            ->get()
            ->each(function (Sample $sample) use (&$events): void {
                $events[] = [
                    'date' => $sample->expected_on?->toDateString(),
                    'kind' => 'Sample',
                    'title' => $sample->code,
                    'meta' => $sample->customer->brand_name,
                    'href' => '/samples',
                    'person_id' => null,
                ];
            });

        TestOrder::query()
            ->with(['customer:id,brand_name', 'standard:id,code', 'owner:id,name'])
            ->where(function ($query) use ($start, $end): void {
                $query->whereBetween('due_on', [$start->toDateString(), $end->toDateString()])
                    ->orWhereBetween('report_on', [$start->toDateString(), $end->toDateString()]);
            })
            ->get()
            ->each(function (TestOrder $order) use (&$events): void {
                $standard = $order->standard;
                $owner = $order->owner;
                $title = $order->code.' · '.($standard instanceof Standard ? $standard->code : 'Test');
                $meta = trim(($owner instanceof User ? $owner->name : 'Unassigned').' · '.$order->customer->brand_name);

                if ($order->due_on !== null) {
                    $events[] = [
                        'date' => $order->due_on->toDateString(),
                        'kind' => 'Testing',
                        'title' => $title,
                        'meta' => $meta,
                        'href' => '/testing',
                        'person_id' => $order->owner_id,
                    ];
                }

                if ($order->report_on !== null && $order->report_on->toDateString() !== $order->due_on?->toDateString()) {
                    $events[] = [
                        'date' => $order->report_on->toDateString(),
                        'kind' => 'Report',
                        'title' => $title,
                        'meta' => $meta,
                        'href' => '/testing',
                        'person_id' => $order->owner_id,
                    ];
                }
            });

        Certification::query()
            ->with('customer:id,brand_name')
            ->whereBetween('expires_on', [$start->toDateString(), $end->toDateString()])
            ->get()
            ->each(function (Certification $certification) use (&$events): void {
                $events[] = [
                    'date' => $certification->expires_on?->toDateString(),
                    'kind' => 'Certificate',
                    'title' => $certification->scheme.' · '.$certification->product,
                    'meta' => $certification->customer->brand_name,
                    'href' => '/certifications/'.$certification->id,
                    'person_id' => $certification->owner_id,
                ];
            });

        $events = array_values(array_filter(
            $events,
            fn (array $event): bool => is_string($event['date']) && ($person === 0 || $event['person_id'] === $person),
        ));

        return Inertia::render('calendar/index', [
            'month' => $start->format('Y-m'),
            'label' => $start->format('F Y'),
            'previous' => $start->copy()->subMonth()->format('Y-m'),
            'next' => $start->copy()->addMonth()->format('Y-m'),
            'person' => $person > 0 ? $person : null,
            'people' => User::query()
                ->withCount(['testOrders as open_tests_count' => fn ($query) => $query->whereNotIn('status', ['issued', 'closed'])])
                ->orderBy('name')
                ->get(['id', 'name', 'accent'])
                ->map(fn (User $user): array => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'accent' => $user->accent,
                    'open_tests' => (int) $user->getAttribute('open_tests_count'),
                ])
                ->all(),
            'events' => $events,
        ]);
    }
}
