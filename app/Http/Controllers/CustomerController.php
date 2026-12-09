<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Customer;
use App\Models\User;
use App\Services\CustomerAlignment;
use App\Support\ActivityLogger;
use App\Support\Catalog;
use App\Support\DriveLibrary;
use App\Support\Sequences;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CustomerController extends Controller
{
    use AuthorizesModules;

    public function lookup(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User || (! $user->canModule('customers') && ! $user->canModule('finance'))) {
            abort(403);
        }

        $term = trim((string) $request->query('q', ''));
        $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $term).'%';
        $query = Customer::query()->orderBy('brand_name');

        if ($term !== '') {
            $query->where(function ($nested) use ($like): void {
                $nested->whereLike('brand_name', $like)
                    ->orWhereLike('legal_name', $like)
                    ->orWhereLike('code', $like)
                    ->orWhereLike('city', $like)
                    ->orWhereLike('gstin', $like);
            });
        }

        $options = $query->limit(20)->get(['id', 'code', 'brand_name', 'legal_name', 'city'])->map(
            fn (Customer $customer): array => [
                'value' => (string) $customer->id,
                'label' => $customer->brand_name,
                'hint' => trim(implode(' · ', array_filter([
                    $customer->code,
                    $customer->legal_name !== $customer->brand_name ? $customer->legal_name : null,
                    $customer->city,
                ]))),
            ],
        )->values()->all();

        return response()->json(['options' => $options]);
    }

    public function index(): Response
    {
        $this->authorizeModule('customers');

        $customers = Customer::query()
            ->with('owner:id,name')
            ->withCount([
                'testOrders as open_tests_count' => fn ($query) => $query->whereNotIn('status', ['closed']),
                'certifications',
                'projects',
            ])
            ->withSum('invoices as invoiced_sum', 'total')
            ->withSum('payments as collected_sum', 'amount')
            ->orderBy('brand_name')
            ->get();

        return Inertia::render('customers/index', [
            'customers' => $customers,
            'people' => $this->people(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $this->authorizeModule('customers', true);
        $data = $this->validated($request);
        $data['code'] = Sequences::next('CUS', Customer::class, 'code');
        $customer = Customer::query()->create($data);
        DriveLibrary::seedFolders($customer, $user->id);
        ActivityLogger::log($customer->id, 'customer', 'Customer file opened.', $customer);
        $this->toast('Customer created. Drive folders are in place.');

        return redirect()->route('customers.show', $customer);
    }

    public function show(Customer $customer): Response
    {
        $this->authorizeModule('customers');

        $customer->load([
            'owner:id,name,title,email',
            'contacts',
            'driveNodes.uploader:id,name',
            'projects.owner:id,name',
            'testOrders.standard:id,code,title',
            'testOrders.lab:id,name,city',
            'certifications.owner:id,name',
            'quotations' => fn ($query) => $query->latest('issue_date'),
            'invoices',
            'samples.lab:id,name',
            'samples.movements.user:id,name',
            'documentRequests.items',
            'activities' => fn ($query) => $query->with('user:id,name')->latest(),
        ]);

        return Inertia::render('customers/show', [
            'customer' => $customer,
            'people' => $this->people(),
        ]);
    }

    public function update(Request $request, Customer $customer, CustomerAlignment $alignment): RedirectResponse
    {
        $this->authorizeModule('customers', true);
        $customer->update($this->validated($request));
        $alignment->alignOpenQuotations($customer->fresh() ?? $customer);
        $this->toast('Customer updated. Open quotations now follow this record.');

        return back();
    }

    public function storeContact(Request $request, Customer $customer): RedirectResponse
    {
        $this->authorizeModule('customers', true);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'role' => ['nullable', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:40'],
            'is_primary' => ['nullable', 'boolean'],
        ]);

        if (! empty($data['is_primary'])) {
            $customer->contacts()->update(['is_primary' => false]);
        }

        $customer->contacts()->create($data);
        ActivityLogger::log($customer->id, 'contact', 'Contact added: '.$data['name'].'.');
        $this->toast('Contact added.');

        return back();
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'legal_name' => ['required', 'string', 'max:180'],
            'brand_name' => ['required', 'string', 'max:180'],
            'gstin' => ['nullable', 'string', 'max:20'],
            'pan' => ['nullable', 'string', 'max:12'],
            'industry' => ['nullable', 'string', 'max:80'],
            'address_line' => ['nullable', 'string', 'max:180'],
            'city' => ['nullable', 'string', 'max:80'],
            'state' => ['nullable', 'string', 'max:80'],
            'pin' => ['nullable', 'string', 'max:12'],
            'website' => ['nullable', 'string', 'max:160'],
            'status' => ['required', Catalog::in('customer_statuses')],
            'owner_id' => ['required', 'exists:users,id'],
            'since' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ]);
    }

    /**
     * @return Collection<int, User>
     */
    private function people(): Collection
    {
        return User::query()->orderBy('name')->get(['id', 'name', 'role', 'title', 'email', 'capacity_hours', 'accent']);
    }
}
