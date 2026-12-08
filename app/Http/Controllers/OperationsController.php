<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Lead;
use App\Models\ProjectTask;
use App\Models\TestOrder;
use App\Models\User;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class OperationsController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $user = $this->authorizeModule('operations');
        $team = $this->team($user);

        $ids = $team->pluck('id')->all();

        $tasks = ProjectTask::query()
            ->with(['project:id,code,name', 'assignee:id,name'])
            ->whereIn('assignee_id', $ids)
            ->where('status', '!=', 'done')
            ->orderBy('due_date')
            ->get();

        $tests = TestOrder::query()
            ->with(['customer:id,brand_name', 'standard:id,code', 'owner:id,name'])
            ->whereIn('owner_id', $ids)
            ->whereNotIn('status', ['closed'])
            ->latest()
            ->get();

        $leads = Lead::query()
            ->with('owner:id,name')
            ->whereIn('owner_id', $ids)
            ->whereNotIn('stage', ['won', 'lost'])
            ->latest()
            ->get();

        return Inertia::render('operations/index', [
            'scope' => $user->role === 'operations_executive' ? 'mine' : ($user->role === 'operations_manager' ? 'team' : 'desk'),
            'team' => $team->map(fn (User $member): array => [
                'id' => $member->id,
                'name' => $member->name,
                'role' => $member->role,
                'title' => $member->title,
            ])->values(),
            'tasks' => $tasks->map(fn (ProjectTask $task): array => [
                'id' => $task->id,
                'title' => $task->title,
                'status' => $task->status,
                'due_date' => $task->due_date?->toDateString(),
                'project' => $task->project?->code,
                'href' => '/projects/'.$task->project_id,
                'person' => $task->assignee?->name,
                'person_id' => $task->assignee_id,
            ])->values(),
            'tests' => $tests->map(fn (TestOrder $order): array => [
                'id' => $order->id,
                'code' => $order->code,
                'status' => $order->status,
                'customer' => $order->customer?->brand_name,
                'standard' => $order->standard?->code,
                'person' => $order->owner?->name,
                'person_id' => $order->owner_id,
            ])->values(),
            'leads' => $leads->map(fn (Lead $lead): array => [
                'id' => $lead->id,
                'company' => $lead->company,
                'stage' => $lead->stage,
                'person' => $lead->owner?->name,
                'person_id' => $lead->owner_id,
            ])->values(),
        ]);
    }

    /**
     * @return Collection<int, User>
     */
    private function team(User $user): Collection
    {
        if ($user->role === 'operations_executive') {
            return User::query()->whereKey($user->id)->get();
        }

        if ($user->role === 'operations_manager') {
            return User::query()
                ->where('id', $user->id)
                ->orWhere('manager_id', $user->id)
                ->orderBy('name')
                ->get();
        }

        return User::query()->orderBy('name')->get();
    }
}
