<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Certification;
use App\Models\CertificationStep;
use App\Models\Customer;
use App\Models\Project;
use App\Models\User;
use App\Support\ActivityLogger;
use App\Support\Catalog;
use App\Support\Sequences;
use App\Support\ServiceDocuments;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CertificationController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $this->authorizeModule('certifications');

        return Inertia::render('certifications/index', [
            'certifications' => Certification::query()
                ->with(['customer:id,brand_name', 'owner:id,name', 'steps'])
                ->latest()
                ->get(),
            'customers' => Customer::query()->orderBy('brand_name')->get(['id', 'brand_name']),
            'projects' => Project::query()->get(['id', 'code', 'name', 'customer_id']),
            'people' => $this->people(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorizeModule('certifications', true);
        $data = $this->validated($request);

        if (! empty($data['project_id'])) {
            $project = Project::query()->find($data['project_id']);
            abort_unless($project instanceof Project && $project->customer_id === (int) $data['customer_id'], 422);
        }

        $data['code'] = Sequences::next('CER', Certification::class, 'code');
        $certification = Certification::query()->create($data);
        $this->writeSteps($certification);
        ServiceDocuments::openFor($certification);
        ActivityLogger::log((int) $certification->customer_id, 'certification', $certification->scheme.' file '.$certification->code.' opened.', $certification);
        $this->toast('Certification file opened.');

        return redirect()->route('certifications.show', $certification);
    }

    public function show(Certification $certification): Response
    {
        $this->authorizeModule('certifications');
        $certification->load([
            'customer:id,brand_name,code',
            'project:id,code,name',
            'owner:id,name,title',
            'steps',
            'documentRequest.items',
        ]);

        return Inertia::render('certifications/show', [
            'certification' => $certification,
            'people' => $this->people(),
        ]);
    }

    public function update(Request $request, Certification $certification): RedirectResponse
    {
        $this->authorizeModule('certifications', true);
        $data = $request->validate([
            'stage' => ['required', 'string', 'max:40'],
            'application_no' => ['nullable', 'string', 'max:80'],
            'authority' => ['nullable', 'string', 'max:120'],
            'filed_on' => ['nullable', 'date'],
            'granted_on' => ['nullable', 'date'],
            'expires_on' => ['nullable', 'date'],
            'fee' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string'],
            'owner_id' => ['required', 'exists:users,id'],
        ]);

        $schemes = Catalog::certSchemes();
        $stages = $schemes[$certification->scheme]['stages'] ?? [];
        abort_unless(array_key_exists($data['stage'], $stages), 422);

        $certification->update($data);
        $keys = array_keys($stages);
        $current = array_search($certification->stage, $keys, true);

        foreach ($certification->steps as $step) {
            $index = array_search($step->stage_key, $keys, true);
            $step->update([
                'done' => $current !== false && $index !== false && $index < $current,
            ]);
        }

        $this->toast('Certification updated.');

        return back();
    }

    public function updateStep(Request $request, CertificationStep $step): RedirectResponse
    {
        $this->authorizeModule('certifications', true);
        $data = $request->validate(['done' => ['required', 'boolean']]);
        $step->update($data);
        $this->toast($data['done'] ? 'Step completed.' : 'Step reopened.');

        return back();
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        $data = $request->validate([
            'customer_id' => ['required', 'exists:customers,id'],
            'project_id' => ['nullable', 'exists:projects,id'],
            'scheme' => ['required', 'in:'.implode(',', array_keys(Catalog::certSchemes()))],
            'subtype' => ['nullable', 'string', 'max:80'],
            'product' => ['required', 'string', 'max:180'],
            'application_no' => ['nullable', 'string', 'max:80'],
            'stage' => ['required', 'string', 'max:40'],
            'authority' => ['nullable', 'string', 'max:120'],
            'filed_on' => ['nullable', 'date'],
            'granted_on' => ['nullable', 'date'],
            'expires_on' => ['nullable', 'date'],
            'owner_id' => ['required', 'exists:users,id'],
            'fee' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string'],
        ]);

        $stages = Catalog::certSchemes()[$data['scheme']]['stages'] ?? [];
        abort_unless(array_key_exists($data['stage'], $stages), 422);

        return $data;
    }

    private function writeSteps(Certification $certification): void
    {
        $stages = Catalog::certSchemes()[$certification->scheme]['stages'] ?? [];
        $keys = array_keys($stages);
        $current = array_search($certification->stage, $keys, true);

        foreach ($keys as $index => $key) {
            $certification->steps()->create([
                'title' => $stages[$key],
                'stage_key' => $key,
                'done' => $current !== false && $index < $current,
                'sort' => $index,
            ]);
        }
    }

    /**
     * @return Collection<int, User>
     */
    private function people(): Collection
    {
        return User::query()->orderBy('name')->get(['id', 'name', 'role', 'title']);
    }
}
