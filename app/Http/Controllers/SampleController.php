<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Customer;
use App\Models\Lab;
use App\Models\Project;
use App\Models\Sample;
use App\Support\ActivityLogger;
use App\Support\Catalog;
use App\Support\Sequences;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SampleController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $this->authorizeModule('testing');

        return Inertia::render('samples/index', [
            'samples' => Sample::query()
                ->with(['customer:id,brand_name', 'project:id,code,name', 'lab:id,name,city'])
                ->latest()
                ->get(),
            'customers' => Customer::query()->orderBy('brand_name')->get(['id', 'brand_name']),
            'projects' => Project::query()->orderBy('code')->get(['id', 'code', 'name', 'customer_id']),
            'labs' => Lab::query()->orderBy('name')->get(['id', 'name', 'city']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorizeModule('testing', true);
        $data = $request->validate([
            'customer_id' => ['required', 'exists:customers,id'],
            'project_id' => ['nullable', 'exists:projects,id'],
            'lab_id' => ['nullable', 'exists:labs,id'],
            'description' => ['required', 'string', 'max:240'],
            'status' => ['required', Catalog::in('sample_statuses')],
            'condition' => ['required', Catalog::in('sample_conditions')],
            'quantity' => ['required', 'numeric', 'min:0.01'],
            'location' => ['nullable', 'string', 'max:80'],
            'expected_on' => ['nullable', 'date'],
            'courier' => ['nullable', 'string', 'max:80'],
            'awb' => ['nullable', 'string', 'max:80'],
            'remarks' => ['nullable', 'string'],
        ]);
        $data['code'] = Sequences::next('SMP', Sample::class, 'code');
        $data['project_id'] = $data['project_id'] ?? null;
        $data['lab_id'] = $data['lab_id'] ?? null;
        $sample = Sample::query()->create($data);
        ActivityLogger::log((int) $sample->customer_id, 'testing', $sample->code.' opened for '.$sample->description.'.', $sample);
        $this->toast('Sample logged.');

        return back();
    }

    public function update(Request $request, Sample $sample): RedirectResponse
    {
        $this->authorizeModule('testing', true);
        $data = $request->validate([
            'status' => ['required', Catalog::in('sample_statuses')],
            'condition' => ['required', Catalog::in('sample_conditions')],
            'location' => ['nullable', 'string', 'max:80'],
            'courier' => ['nullable', 'string', 'max:80'],
            'awb' => ['nullable', 'string', 'max:80'],
            'received_on' => ['nullable', 'date'],
            'dispatch_on' => ['nullable', 'date'],
            'expected_on' => ['nullable', 'date'],
        ]);
        $sample->update($data);
        $this->toast('Sample updated.');

        return back();
    }
}
