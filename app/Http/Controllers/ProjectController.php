<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Customer;
use App\Models\Project;
use App\Models\ProjectPart;
use App\Models\ProjectTask;
use App\Models\ProjectTimeEntry;
use App\Models\Reminder;
use App\Models\User;
use App\Models\WorkCategory;
use App\Support\ActivityLogger;
use App\Support\Catalog;
use App\Support\Sequences;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProjectController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $user = $this->authorizeModule('projects');
        $director = $user->role === 'director';

        return Inertia::render('projects/index', [
            'projects' => Project::query()
                ->with(['customer:id,brand_name', 'owner:id,name', 'workCategory:id,name'])
                ->withCount([
                    'tasks',
                    'tasks as done_tasks_count' => fn ($query) => $query->where('status', 'done'),
                ])
                ->orderByRaw("case status when 'active' then 1 when 'review' then 2 when 'planned' then 3 when 'backlog' then 4 else 5 end")
                ->get(),
            'customers' => Customer::query()->orderBy('brand_name')->get(['id', 'brand_name']),
            'people' => $this->people(),
            'categories' => $this->categories($director),
            'director' => $director,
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
            'work_category_id' => ['nullable', 'exists:work_categories,id'],
            'start_date' => ['nullable', 'date'],
            'target_date' => ['nullable', 'date'],
            'parts' => ['nullable', 'array'],
            'parts.*' => ['string', Rule::in(array_keys(ProjectPart::kinds()))],
            'other_title' => ['nullable', 'string', 'max:160'],
        ]);

        $selected = array_values(array_unique(is_array($data['parts'] ?? null) ? $data['parts'] : []));

        if (in_array('other', $selected, true) && trim((string) ($data['other_title'] ?? '')) === '') {
            throw ValidationException::withMessages([
                'other_title' => 'Name the other work on this project.',
            ]);
        }

        unset($data['parts'], $data['other_title']);
        $data['code'] = Sequences::next('PRJ', Project::class, 'code');
        $project = Project::query()->create($data);
        $this->openParts($project, $selected, trim((string) $request->input('other_title', '')));
        ActivityLogger::log((int) $project->customer_id, 'project', 'Project '.$project->code.' opened.', $project);
        $this->toast('Project opened.');

        return redirect()->route('projects.show', $project);
    }

    public function show(Project $project): Response
    {
        $user = $this->authorizeModule('projects');
        $director = $user->role === 'director';
        $project->load([
            'customer:id,brand_name,code,owner_id',
            'customer.owner:id,name,title,manager_id',
            'customer.owner.manager:id,name,title',
            'owner:id,name,title',
            'renewalOwner:id,name,title',
            'tasks.assignee:id,name',
            'workCategory:id,name',
            'quotations:id,project_id,number,subject,status,total,issue_date',
            'testOrders.standard:id,code',
            'testOrders.lab:id,name',
            'samples:id,project_id,code,description,status',
            'certifications:id,project_id,code,scheme,product,stage',
            'documentRequests.items',
            'documentRequests.certification:id,code,scheme',
            'documentRequests.testOrder:id,code',
            'parts',
        ]);
        $entries = $project->timeEntries()->with('user:id,name')->orderByDesc('worked_on')->orderByDesc('id')->get();
        $hours = round((float) $entries->sum('hours'), 2);
        $rate = $project->work_category_id === null
            ? null
            : WorkCategory::query()->whereKey($project->work_category_id)->value('hourly_rate');
        $priced = $director && is_numeric($rate);

        $senior = $this->seniorOnAccount($project);

        return Inertia::render('projects/show', [
            'project' => $project,
            'renewalFlag' => $senior instanceof User ? [
                'name' => $senior->name,
                'title' => $senior->title,
            ] : null,
            'people' => $this->people(),
            'categories' => $this->categories(false),
            'director' => $director,
            'time' => [
                'hours' => $hours,
                'rate' => $priced ? (float) $rate : null,
                'value' => $priced ? round($hours * (float) $rate, 2) : null,
                'entries' => $entries->map(fn (ProjectTimeEntry $entry): array => [
                    'id' => $entry->id,
                    'hours' => (float) $entry->hours,
                    'note' => $entry->note,
                    'worked_on' => $entry->worked_on instanceof CarbonInterface ? $entry->worked_on->toDateString() : null,
                    'user' => $entry->user?->name,
                ])->values()->all(),
            ],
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
            'requires_renewal' => ['sometimes', 'boolean'],
            'renewal_months' => ['nullable', 'integer', 'min:1', 'max:60'],
            'renewal_on' => ['nullable', 'date', 'required_if:requires_renewal,true,1'],
            'renewal_until' => ['nullable', 'date'],
            'work_category_id' => ['sometimes', 'nullable', 'exists:work_categories,id'],
        ]);

        $wantsRenewal = $request->boolean('requires_renewal');

        if ($request->exists('requires_renewal') && ! $wantsRenewal) {
            $data['requires_renewal'] = false;
            $data['renewal_on'] = null;
            $data['renewal_until'] = null;
            $data['renewal_opened_for'] = null;
            $data['renewal_owner_id'] = null;
        }

        $senior = null;

        if ($wantsRenewal) {
            $senior = $this->seniorOnAccount($project);

            if ($senior instanceof User) {
                $data['renewal_owner_id'] = $senior->id;
            }
        }

        if ($data['status'] === 'delivered' && $project->delivered_on === null) {
            $data['delivered_on'] = today()->toDateString();
        }

        $project->update($data);

        if ($wantsRenewal && $senior instanceof User) {
            $this->flagRenewal($project, $senior);
            $this->toast('Case closed. Renewal follow-up flagged to '.$senior->name.'.');
        } elseif ($request->exists('requires_renewal') && ! $wantsRenewal) {
            Reminder::query()->where('reminder_key', 'renewal-flag-'.$project->id)->delete();
            $this->toast($data['status'] === 'delivered' ? 'Case closed with no renewal follow-up.' : 'Renewal follow-up removed.');
        } else {
            $this->toast($data['status'] === 'delivered' ? 'Project marked delivered.' : 'Project updated.');
        }

        return back();
    }

    public function storeTime(Request $request, Project $project): RedirectResponse
    {
        $user = $this->authorizeModule('projects', true);
        $data = $request->validate([
            'hours' => ['required', 'numeric', 'min:0.25', 'max:24'],
            'note' => ['nullable', 'string', 'max:240'],
        ]);
        $project->timeEntries()->create([
            'user_id' => $user->id,
            'hours' => $data['hours'],
            'note' => $data['note'] ?? null,
            'worked_on' => today()->toDateString(),
        ]);
        ActivityLogger::log(
            (int) $project->customer_id,
            'project',
            $user->name.' logged '.$data['hours'].' hours on '.$project->code.'.',
            $project,
        );
        $this->toast('Time logged.');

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

    public function storePart(Request $request, Project $project): RedirectResponse
    {
        $this->authorizeModule('projects', true);
        $data = $request->validate([
            'kind' => ['required', Rule::in(array_keys(ProjectPart::kinds()))],
            'title' => ['nullable', 'string', 'max:160'],
        ]);
        $kind = $data['kind'];

        if ($kind !== 'other' && $project->parts()->where('kind', $kind)->exists()) {
            $this->toast(ProjectPart::kinds()[$kind].' is already on this project.', 'warning');

            return back();
        }

        if ($kind === 'other' && trim((string) ($data['title'] ?? '')) === '') {
            throw ValidationException::withMessages([
                'title' => 'Name the other work on this project.',
            ]);
        }

        $this->openParts($project, [$kind], trim((string) ($data['title'] ?? '')));
        $this->toast(ProjectPart::kinds()[$kind].' added to '.$project->code.'.');

        return back();
    }

    public function updatePart(Request $request, ProjectPart $part): RedirectResponse
    {
        $this->authorizeModule('projects', true);
        $data = $request->validate([
            'status' => ['sometimes', Rule::in(['open', 'doing', 'done'])],
            'title' => ['sometimes', 'string', 'max:160'],
            'notes' => ['nullable', 'string', 'max:500'],
            'due_on' => ['nullable', 'date'],
        ]);
        $part->update($data);
        $this->toast('Project work updated.');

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

    private function seniorOnAccount(Project $project): ?User
    {
        $project->loadMissing(['customer.owner.manager', 'owner']);
        $marked = $project->customer?->owner;

        if ($marked instanceof User) {
            $manager = $marked->manager;

            return $manager instanceof User ? $manager : $marked;
        }

        return $project->owner;
    }

    private function flagRenewal(Project $project, User $senior): void
    {
        $project->loadMissing('customer:id,brand_name');
        $due = $project->renewal_on;
        $account = $project->customer;
        $customer = $account instanceof Customer ? $account->brand_name : $project->code;

        Reminder::query()->updateOrCreate(
            ['reminder_key' => 'renewal-flag-'.$project->id],
            [
                'user_id' => $senior->id,
                'title' => 'Renewal follow-up · '.$customer,
                'body' => $project->code.' was closed and the customer needs a renewal follow-up'.($due instanceof CarbonInterface ? ', due '.$due->format('d M Y') : '').'.',
                'kind' => 'renewal',
                'due_on' => $due instanceof CarbonInterface ? $due->toDateString() : today()->toDateString(),
                'href' => '/projects/'.$project->id,
            ],
        );
        ActivityLogger::log(
            (int) $project->customer_id,
            'project',
            'Renewal follow-up for '.$project->code.' flagged to '.$senior->name.'.',
            $project,
        );
    }

    /**
     * @param  list<string>  $kinds
     */
    private function openParts(Project $project, array $kinds, string $otherTitle): void
    {
        $labels = ProjectPart::kinds();

        foreach ($kinds as $kind) {
            if (! array_key_exists($kind, $labels)) {
                continue;
            }

            $project->parts()->create([
                'kind' => $kind,
                'title' => $kind === 'other' && $otherTitle !== '' ? $otherTitle : $labels[$kind],
                'status' => 'open',
            ]);
        }

        if (in_array('renewal', $kinds, true) && ! $project->requires_renewal) {
            $due = $project->target_date ?? today()->addYear();
            $project->update([
                'requires_renewal' => true,
                'renewal_months' => max(12, (int) $project->renewal_months),
                'renewal_on' => $project->renewal_on ?? $due,
            ]);
        }
    }

    /**
     * Names for everyone. The hourly rate is included only for a director.
     *
     * @return list<array{id: int, name: string, hourly_rate?: float}>
     */
    private function categories(bool $withRate): array
    {
        $columns = $withRate ? ['id', 'name', 'hourly_rate'] : ['id', 'name'];

        $rows = WorkCategory::query()
            ->where('active', true)
            ->orderBy('name')
            ->get($columns)
            ->map(function (WorkCategory $category) use ($withRate): array {
                $row = [
                    'id' => $category->id,
                    'name' => $category->name,
                ];

                if ($withRate) {
                    $row['hourly_rate'] = (float) $category->hourly_rate;
                }

                return $row;
            })
            ->all();

        return array_values($rows);
    }

    /**
     * @return Collection<int, User>
     */
    private function people(): Collection
    {
        return User::query()->orderBy('name')->get(['id', 'name', 'role', 'title', 'email', 'capacity_hours', 'accent']);
    }
}
