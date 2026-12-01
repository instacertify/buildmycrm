<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Certification;
use App\Models\Lead;
use App\Models\ProjectTask;
use App\Models\Sample;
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
                ];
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
                ];
            });

        return Inertia::render('calendar/index', [
            'month' => $start->format('Y-m'),
            'label' => $start->format('F Y'),
            'previous' => $start->copy()->subMonth()->format('Y-m'),
            'next' => $start->copy()->addMonth()->format('Y-m'),
            'events' => array_values(array_filter($events, fn (array $event): bool => is_string($event['date']))),
        ]);
    }
}
