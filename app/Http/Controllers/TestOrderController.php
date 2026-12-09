<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Customer;
use App\Models\LabPrice;
use App\Models\Project;
use App\Models\Sample;
use App\Models\Standard;
use App\Models\TestOrder;
use App\Models\User;
use App\Services\CustomerAlignment;
use App\Support\ActivityLogger;
use App\Support\Catalog;
use App\Support\PriceBook;
use App\Support\SampleQr;
use App\Support\Sequences;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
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
                    'owner:id,name,manager_id',
                    'owner.manager:id,name',
                    'samples:id,test_order_id,code',
                ])
                ->latest()
                ->get()
                ->map(function (TestOrder $order): array {
                    $row = $order->toArray();
                    $token = $order->share_token;
                    $row['ask_url'] = is_string($token) && $token !== '' ? url('/t/'.$token) : null;
                    $row['product_received'] = $order->product_received_at !== null;
                    $row['product_name'] = is_array($order->product) ? ($order->product['product_name'] ?? null) : null;
                    $owner = $order->owner;
                    $manager = $owner instanceof User ? $owner->manager : null;
                    $row['handler'] = $owner instanceof User ? $owner->name : null;
                    $row['team_manager'] = $manager instanceof User ? $manager->name : null;

                    return $row;
                })
                ->values(),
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
            'print_labels' => ['nullable', 'boolean'],
        ]);

        $offer = LabPrice::query()
            ->where('lab_id', $data['lab_id'])
            ->where('standard_id', $data['standard_id'])
            ->first();

        abort_unless($offer instanceof LabPrice, 422, 'That laboratory does not test this standard.');

        $data['lab_cost'] = $offer->price;
        $due = $data['due_on'] ?? '';

        if (! is_string($due) || $due === '') {
            $data['due_on'] = today()->addDays((int) $offer->tat_days)->toDateString();
        }

        if (! empty($data['project_id'])) {
            $project = Project::query()->find($data['project_id']);
            abort_unless($project instanceof Project && $project->customer_id === (int) $data['customer_id'], 422);
        }

        $data['code'] = Sequences::next('TST', TestOrder::class, 'code');
        unset($data['print_labels']);
        $order = TestOrder::query()->create($data);
        $order->load('standard:id,code', 'lab:id,name');
        ActivityLogger::log(
            (int) $order->customer_id,
            'testing',
            $order->code.' placed with '.$order->lab?->name.' for '.$order->standard?->code.'.',
            $order,
        );

        if ($request->boolean('print_labels')) {
            $this->labelSample($order, $user);
            $this->toast('Test allocated. QR labels are ready for '.$order->code.'.');

            return redirect()->route('testing.labels', $order);
        }

        $this->toast('Test allocated.');

        return back();
    }

    public function share(TestOrder $testOrder): RedirectResponse
    {
        $this->authorizeModule('testing', true);
        $token = $testOrder->share_token;

        if (! is_string($token) || $token === '') {
            $token = Str::random(48);
            $testOrder->forceFill([
                'share_token' => $token,
                'product_shared_at' => now(),
            ])->save();
        }

        ActivityLogger::log((int) $testOrder->customer_id, 'testing', 'Product details requested from the customer for '.$testOrder->code.'.', $testOrder);
        $this->toast('Customer link is ready: '.url('/t/'.$token));

        return back();
    }

    public function labels(TestOrder $testOrder): View
    {
        $this->authorizeModule('testing');
        $testOrder->load(['customer:id,brand_name', 'standard:id,code,title', 'lab:id,name', 'samples']);
        $brand = config('meridian.firm.brand');
        $brandName = is_string($brand) ? $brand : 'Instacertify';

        $labels = $testOrder->samples->map(function (Sample $sample): array {
            $url = url('/scan/'.$sample->code);

            return [
                'code' => $sample->code,
                'trf' => $sample->trf_number ?: $sample->code,
                'url' => $url,
                'svg' => SampleQr::svg($url),
            ];
        })->all();

        if ($labels === []) {
            $url = url('/scan/'.$testOrder->code);
            $labels[] = [
                'code' => $testOrder->code,
                'trf' => $testOrder->code,
                'url' => $url,
                'svg' => SampleQr::svg($url),
            ];
        }

        return view('testing.labels', [
            'order' => $testOrder,
            'labels' => $labels,
            'product' => is_array($testOrder->product) ? $testOrder->product : [],
            'brand' => $brandName,
        ]);
    }

    public function addLabel(TestOrder $testOrder): RedirectResponse
    {
        $user = $this->authorizeModule('testing', true);
        $this->labelSample($testOrder, $user);
        $this->toast('Another sample label was added for '.$testOrder->code.'.');

        return redirect()->route('testing.labels', $testOrder);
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

    private function labelSample(TestOrder $order, User $user): Sample
    {
        $order->loadMissing('standard:id,code');
        $standard = $order->standard;
        $sample = Sample::query()->create([
            'code' => Sequences::next('SMP', Sample::class, 'code'),
            'trf_number' => $order->code,
            'customer_id' => $order->customer_id,
            'project_id' => $order->project_id,
            'test_order_id' => $order->id,
            'lab_id' => $order->lab_id,
            'status' => 'awaited',
            'description' => ($standard instanceof Standard ? $standard->code : 'Test').' sample',
            'condition' => $order->sample_condition !== '' ? $order->sample_condition : 'pending',
            'quantity' => 1,
        ]);
        $sample->movements()->create([
            'user_id' => $user->id,
            'status' => $sample->status,
            'note' => 'QR label opened for '.$order->code.'.',
        ]);
        ActivityLogger::log((int) $order->customer_id, 'testing', $sample->code.' labelled for '.$order->code.'.', $sample);

        return $sample;
    }
}
