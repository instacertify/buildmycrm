<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Customer;
use App\Models\LabPrice;
use App\Models\Project;
use App\Models\TestOrder;
use App\Models\User;
use App\Services\CustomerAlignment;
use App\Support\ActivityLogger;
use App\Support\Catalog;
use App\Support\PriceBook;
use App\Support\Sequences;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TestOrderController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $this->authorizeModule('testing');

        return Inertia::render('testing/index', [
            'orders' => TestOrder::query()
                ->with([
                    'customer:id,brand_name',
                    'project:id,code,name',
                    'standard:id,code,title,family,scheme',
                    'lab:id,name,city',
                    'owner:id,name',
                ])
                ->latest()
                ->get(),
            'customers' => Customer::query()->orderBy('brand_name')->get(['id', 'brand_name']),
            'projects' => Project::query()->orderBy('code')->get(['id', 'code', 'name', 'customer_id']),
            'offers' => $this->offers(),
            'people' => User::query()->orderBy('name')->get(['id', 'name', 'role', 'title']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $this->authorizeModule('testing', true);
        $data = $request->validate([
            'customer_id' => ['required', 'exists:customers,id'],
            'project_id' => ['nullable', 'exists:projects,id'],
            'standard_id' => ['required', 'exists:standards,id'],
            'lab_id' => ['required', 'exists:labs,id'],
            'status' => ['required', Catalog::in('test_statuses')],
            'sample_code' => ['nullable', 'string', 'max:80'],
            'sample_condition' => ['required', Catalog::in('sample_conditions')],
            'quoted_price' => ['required', 'numeric', 'min:0'],
            'lab_cost' => ['required', 'numeric', 'min:0'],
            'received_on' => ['nullable', 'date'],
            'due_on' => ['nullable', 'date'],
            'owner_id' => ['required', 'exists:users,id'],
            'notes' => ['nullable', 'string'],
        ]);

        $offer = LabPrice::query()
            ->where('lab_id', $data['lab_id'])
            ->where('standard_id', $data['standard_id'])
            ->first();

        abort_unless($offer instanceof LabPrice, 422, 'That laboratory does not test this standard.');

        if (! empty($data['project_id'])) {
            $project = Project::query()->find($data['project_id']);
            abort_unless($project instanceof Project && $project->customer_id === (int) $data['customer_id'], 422);
        }

        $data['code'] = Sequences::next('TST', TestOrder::class, 'code');
        $order = TestOrder::query()->create($data);
        $order->load('standard:id,code', 'lab:id,name');
        ActivityLogger::log(
            (int) $order->customer_id,
            'testing',
            $order->code.' placed with '.$order->lab?->name.' for '.$order->standard?->code.'.',
            $order,
        );
        $this->toast('Test allocated.');

        return back();
    }

    public function update(Request $request, TestOrder $testOrder, CustomerAlignment $alignment): RedirectResponse
    {
        $user = $this->authorizeModule('testing', true);
        $data = $request->validate([
            'status' => ['required', Catalog::in('test_statuses')],
            'sample_condition' => ['required', Catalog::in('sample_conditions')],
            'sample_code' => ['nullable', 'string', 'max:80'],
            'received_on' => ['nullable', 'date'],
            'due_on' => ['nullable', 'date'],
            'report_on' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
            'owner_id' => ['required', 'exists:users,id'],
        ]);

        if ($data['status'] === 'issued' && empty($data['report_on'])) {
            $data['report_on'] = today();
        }

        $wasIssued = $testOrder->status === 'issued';
        $testOrder->update($data);

        if ($testOrder->status === 'issued') {
            $alignment->fileReport($testOrder, $user->id);

            if (! $wasIssued) {
                ActivityLogger::log(
                    (int) $testOrder->customer_id,
                    'testing',
                    'Report '.$testOrder->code.' filed on the customer record.',
                    $testOrder,
                );
            }
        }

        $this->toast('Test updated.');

        return back();
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function offers(): array
    {
        return PriceBook::offers();
    }
}
