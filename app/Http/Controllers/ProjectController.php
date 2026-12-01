<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Customer;
use App\Models\Project;
use App\Models\ProjectTask;
use App\Models\User;
use App\Support\ActivityLogger;
use App\Support\Catalog;
use App\Support\Sequences;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProjectController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $this->authorizeModule('projects');

        return Inertia::render('projects/index', [
            'projects' => Project::query()
                ->with(['customer:id,brand_name', 'owner:id,name'])
                ->withCount([
                    'tasks',
                    'tasks as done_tasks_count' => fn ($query) => $query->where('status', 'done'),
                ])
                ->orderByRaw("case status when 'active' then 1 when 'review' then 2 when 'planned' then 3 when 'backlog' then 4 else 5 end")
                ->get(),
            'customers' => Customer::query()->orderBy('brand_name')->get(['id', 'brand_name']),
            'people' => $this->people(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorizeModule('projects', true);
        $data = $request->validate([
            'customer_id' => ['required', 'exists:customers,id'],
            'name' => ['required', 'string', 'max:160'],
            'summary' => ['nullable', 'string'],
            'status' => ['required', Catalog::in('project_statuses')],
            'priority' => ['required', Catalog::in('priorities')],
            'health' => ['required', Catalog::in('health')],
            'owner_id' => ['required', 'exists:users,id'],
            'start_date' => ['nullable', 'date'],
            'target_date' => ['nullable', 'date'],
        ]);

        $data['code'] = Sequences::next('PRJ', Project::class, 'code');
        $project = Project::query()->create($data);
        ActivityLogger::log((int) $project->customer_id, 'project', 'Project '.$project->code.' opened.', $project);
        $this->toast('Project opened.');

        return redirect()->route('projects.show', $project);
    }

    public function show(Project $project): Response
    {
        $this->authorizeModule('projects');
        $project->load(['customer:id,brand_name,code', 'owner:id,name,title', 'tasks.assignee:id,name']);

        return Inertia::render('projects/show', [
            'project' => $project,
            'people' => $this->people(),
        ]);
    }

    public function update(Request $request, Project $project): RedirectResponse
    {
        $this->authorizeModule('projects', true);
        $data = $request->validate([
            'status' => ['required', Catalog::in('project_statuses')],
            'priority' => ['required', Catalog::in('priorities')],
            'health' => ['required', Catalog::in('health')],
            'owner_id' => ['required', 'exists:users,id'],
            'target_date' => ['nullable', 'date'],
            'summary' => ['nullable', 'string'],
        ]);
        $project->update($data);
        $this->toast('Project updated.');

        return back();
    }

    public function storeTask(Request $request, Project $project): RedirectResponse
    {
        $this->authorizeModule('projects', true);
        $data = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'status' => ['required', Catalog::in('task_statuses')],
            'priority' => ['required', Catalog::in('priorities')],
            'assignee_id' => ['nullable', 'exists:users,id'],
            'due_date' => ['nullable', 'date'],
        ]);
        $data['sort'] = (int) $project->tasks()->max('sort') + 1;
        $project->tasks()->create($data);
        $this->toast('Task added.');

        return back();
    }

    public function updateTask(Request $request, ProjectTask $task): RedirectResponse
    {
        $this->authorizeModule('projects', true);
        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:180'],
            'status' => ['sometimes', Catalog::in('task_statuses')],
            'priority' => ['sometimes', Catalog::in('priorities')],
            'assignee_id' => ['nullable', 'exists:users,id'],
            'due_date' => ['nullable', 'date'],
        ]);
        $task->update($data);
        $this->toast('Task updated.');

        return back();
    }

    /**
     * @return Collection<int, User>
     */
    private function people(): Collection
    {
        return User::query()->orderBy('name')->get(['id', 'name', 'role', 'title', 'email', 'capacity_hours', 'accent']);
    }
}
