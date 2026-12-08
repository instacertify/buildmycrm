<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Certification;
use App\Models\Lead;
use App\Models\ProjectTask;
use App\Models\TestOrder;
use App\Models\User;
use App\Support\Catalog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TeamController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $this->authorizeModule('team');

        $tasks = ProjectTask::query()
            ->with(['project:id,code,name', 'assignee:id,name'])
            ->where('status', '!=', 'done')
            ->get();

        $tests = TestOrder::query()
            ->with('customer:id,brand_name')
            ->whereNotIn('status', ['closed'])
            ->get();

        $certs = Certification::query()
            ->with('customer:id,brand_name')
            ->whereNotIn('stage', ['grant'])
            ->get();

        $leads = Lead::query()->whereNotIn('stage', ['won', 'lost'])->get();

        $people = User::query()->with('manager:id,name')->orderBy('name')->get()->map(function (User $user) use ($tasks, $tests, $certs, $leads): array {
            $ownTasks = $tasks->where('assignee_id', $user->id)->values();
            $ownTests = $tests->where('owner_id', $user->id)->values();
            $ownCerts = $certs->where('owner_id', $user->id)->values();
            $ownLeads = $leads->where('owner_id', $user->id)->values();
            $hours = ($ownTasks->count() * 6) + ($ownTests->count() * 8) + ($ownCerts->count() * 10) + ($ownLeads->count() * 4);

            return [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'title' => $user->title,
                'manager_id' => $user->manager_id,
                'manager_name' => $user->manager?->name,
                'abilities' => $user->abilityList(),
                'accent' => $user->accent,
                'capacity_hours' => $user->capacity_hours,
                'load_hours' => $hours,
                'load' => $user->capacity_hours > 0 ? round($hours / $user->capacity_hours, 2) : 0,
                'tasks' => $ownTasks->map(fn (ProjectTask $task): array => [
                    'id' => $task->id,
                    'title' => $task->title,
                    'status' => $task->status,
                    'project' => $task->project?->code,
                    'href' => '/projects/'.$task->project_id,
                ])->all(),
                'tests' => $ownTests->map(fn (TestOrder $order): array => [
                    'id' => $order->id,
                    'title' => $order->code,
                    'meta' => $order->customer->brand_name ?? '',
                    'status' => $order->status,
                    'href' => '/testing',
                ])->all(),
                'certifications' => $ownCerts->map(fn (Certification $certification): array => [
                    'id' => $certification->id,
                    'title' => $certification->code,
                    'meta' => $certification->scheme.' · '.($certification->customer->brand_name ?? ''),
                    'href' => '/certifications/'.$certification->id,
                ])->all(),
                'leads' => $ownLeads->map(fn (Lead $lead): array => [
                    'id' => $lead->id,
                    'title' => $lead->company,
                    'stage' => $lead->stage,
                    'href' => '/leads/'.$lead->id,
                ])->all(),
            ];
        })->values();

        return Inertia::render('team/index', [
            'people' => $people,
        ]);
    }

    public function update(Request $request, User $member): RedirectResponse
    {
        $actor = $this->authorizeModule('team', true);
        abort_unless($actor->role === 'director', 403);

        $data = $request->validate([
            'role' => ['required', Catalog::in('roles')],
            'title' => ['nullable', 'string', 'max:120'],
            'manager_id' => ['nullable', 'exists:users,id'],
        ]);

        if (($data['manager_id'] ?? null) === $member->id) {
            $data['manager_id'] = null;
        }

        $member->update($data);
        $this->toast($member->name.' now works as '.Catalog::map('roles')[$member->role].'.');

        return back();
    }
}
