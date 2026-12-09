<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Customer;
use App\Models\CustomerContact;
use App\Models\Lead;
use App\Models\LeadActivity;
use App\Models\LeadOption;
use App\Models\User;
use App\Support\ActivityLogger;
use App\Support\Catalog;
use App\Support\DriveLibrary;
use App\Support\LeadLists;
use App\Support\Sequences;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class LeadController extends Controller
{
    use AuthorizesModules;

    public function lookup(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User || (! $user->canModule('leads') && ! $user->canModule('finance'))) {
            abort(403);
        }

        $term = trim((string) $request->query('q', ''));
        $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $term).'%';
        $query = Lead::query()->latest();

        if ($term !== '') {
            $query->where(function ($nested) use ($like): void {
                $nested->whereLike('company', $like)
                    ->orWhereLike('contact_name', $like)
                    ->orWhereLike('email', $like)
                    ->orWhereLike('city', $like);
            });
        }

        $options = $query->limit(20)->get(['id', 'company', 'contact_name', 'city', 'customer_id'])->map(
            fn (Lead $lead): array => [
                'value' => (string) $lead->id,
                'label' => $lead->company,
                'hint' => trim(implode(' · ', array_filter([$lead->contact_name, $lead->city]))),
            ],
        )->values()->all();

        return response()->json(['options' => $options]);
    }

    public function index(): Response
    {
        $this->authorizeModule('leads');

        return Inertia::render('leads/index', [
            'leads' => Lead::query()->with(['owner:id,name', 'customer:id,brand_name'])->latest()->get(),
            'people' => $this->people(),
            'lists' => [
                'sources' => LeadLists::sources(),
                'cities' => LeadLists::names('city'),
                'countries' => LeadLists::names('country'),
                'services' => LeadLists::names('service'),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $this->authorizeModule('leads', true);
        $data = $this->validated($request);

        if (! isset($data['country']) || ! is_string($data['country']) || $data['country'] === '') {
            $data['country'] = 'India';
        }

        $lead = Lead::query()->create($data);
        $this->note($lead, $user, 'note', 'Lead opened.');
        $this->toast('Lead saved.');

        return redirect()->route('leads.show', $lead);
    }

    public function show(Lead $lead): Response
    {
        $this->authorizeModule('leads');
        $lead->load([
            'owner:id,name,title',
            'customer:id,brand_name,code,status',
            'customer.projects:id,customer_id,code,name,status,priority',
            'customer.quotations:id,customer_id,number,subject,status,total,issue_date,project_id',
            'quotations:id,lead_id,customer_id,number,subject,status,total,issue_date,project_id',
            'activities.user:id,name',
        ]);

        return Inertia::render('leads/show', [
            'lead' => $lead,
            'people' => $this->people(),
        ]);
    }

    public function quote(Lead $lead): RedirectResponse
    {
        $user = $this->authorizeModule('leads', true);
        $this->authorizeModule('finance', true);

        $customer = $lead->customer;

        if (! $customer instanceof Customer) {
            $customer = Customer::query()->create([
                'code' => Sequences::next('CUS', Customer::class, 'code'),
                'legal_name' => $lead->company,
                'brand_name' => $lead->company,
                'city' => $lead->city,
                'country' => $lead->country,
                'status' => 'onboarding',
                'owner_id' => $lead->owner_id ?? $user->id,
                'since' => today(),
                'notes' => $lead->product_interest,
            ]);

            CustomerContact::query()->create([
                'customer_id' => $customer->id,
                'name' => $lead->contact_name,
                'email' => $lead->email,
                'phone' => $lead->phone,
                'role' => 'Primary contact',
                'is_primary' => true,
            ]);

            DriveLibrary::seedFolders($customer, $user->id);
            $lead->update([
                'customer_id' => $customer->id,
                'stage' => in_array($lead->stage, ['new', 'contacted', 'qualified', 'scoping'], true) ? 'quoted' : $lead->stage,
            ]);
            $this->note($lead, $user, 'stage', 'Customer '.$customer->code.' opened for quotation.');
            ActivityLogger::log($customer->id, 'customer', 'Customer opened from lead '.$lead->company.' to prepare a quotation.', $customer);
        }

        return redirect()->route('quotations.create', [
            'customer' => $customer->id,
            'lead' => $lead->id,
        ]);
    }

    public function update(Request $request, Lead $lead): RedirectResponse
    {
        $user = $this->authorizeModule('leads', true);
        $before = $lead->stage;
        $lead->update($this->validated($request));

        if ($before !== $lead->stage) {
            $stages = Catalog::map('lead_stages');
            $this->note($lead, $user, 'stage', 'Stage moved to '.($stages[$lead->stage] ?? $lead->stage).'.');
        }

        $this->toast('Lead updated.');

        return back();
    }

    public function noteStore(Request $request, Lead $lead): RedirectResponse
    {
        $user = $this->authorizeModule('leads', true);
        $data = $request->validate(['body' => ['required', 'string', 'max:2000']]);
        $this->note($lead, $user, 'note', $data['body']);
        $this->toast('Note added.');

        return back();
    }

    public function convert(Lead $lead): RedirectResponse
    {
        $user = $this->authorizeModule('leads', true);

        if ($lead->customer_id !== null) {
            return redirect()->route('customers.show', $lead->customer_id);
        }

        $customer = Customer::query()->create([
            'code' => Sequences::next('CUS', Customer::class, 'code'),
            'legal_name' => $lead->company,
            'brand_name' => $lead->company,
            'city' => $lead->city,
            'country' => $lead->country,
            'status' => 'onboarding',
            'owner_id' => $lead->owner_id ?? $user->id,
            'since' => today(),
            'notes' => $lead->product_interest,
        ]);

        CustomerContact::query()->create([
            'customer_id' => $customer->id,
            'name' => $lead->contact_name,
            'email' => $lead->email,
            'phone' => $lead->phone,
            'role' => 'Primary contact',
            'is_primary' => true,
        ]);

        DriveLibrary::seedFolders($customer, $user->id);
        $lead->update(['stage' => 'won', 'customer_id' => $customer->id]);
        $this->note($lead, $user, 'stage', 'Converted to customer '.$customer->code.'.');
        ActivityLogger::log($customer->id, 'customer', 'Customer opened from lead '.$lead->company.'.', $customer);
        $this->toast('Customer created and the drive is ready.');

        return redirect()->route('customers.show', $customer);
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'company' => ['required', 'string', 'max:160'],
            'contact_name' => ['required', 'string', 'max:160'],
            'email' => ['nullable', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:40'],
            'source' => ['required', 'string', 'max:80', function (string $attribute, mixed $value, \Closure $fail): void {
                if (! is_string($value) || ! LeadLists::allowsSource($value)) {
                    $fail('Choose a lead source, or add it to the list.');
                }
            }],
            'stage' => ['required', Catalog::in('lead_stages')],
            'estimated_value' => ['required', 'numeric', 'min:0'],
            'owner_id' => ['required', 'exists:users,id'],
            'next_follow_up' => ['nullable', 'date'],
            'city' => ['nullable', 'string', 'max:80', function (string $attribute, mixed $value, \Closure $fail): void {
                if (! is_string($value) || trim($value) === '') {
                    return;
                }

                if (! LeadLists::has('city', trim($value))) {
                    $fail('Choose a city, or add it to the list.');
                }
            }],
            'country' => ['nullable', 'string', 'max:80', function (string $attribute, mixed $value, \Closure $fail): void {
                if (! is_string($value) || trim($value) === '') {
                    return;
                }

                if (! LeadLists::has('country', trim($value))) {
                    $fail('Choose a country, or add it to the list.');
                }
            }],
            'product_interest' => ['nullable', 'string', 'max:240'],
            'request_category' => ['nullable', 'string', 'max:80'],
            'project_type' => ['nullable', 'string', 'max:120', function (string $attribute, mixed $value, \Closure $fail): void {
                if (! is_string($value) || trim($value) === '') {
                    return;
                }

                if (! LeadLists::has('service', trim($value))) {
                    $fail('Choose a service, or add it to the list.');
                }
            }],
            'whatsapp' => ['nullable', 'string', 'max:40'],
            'notes' => ['nullable', 'string'],
            'lost_reason' => ['nullable', 'string', 'max:240'],
        ]);
    }

    public function storeOption(Request $request): RedirectResponse
    {
        $this->authorizeModule('leads', true);
        $data = $request->validate([
            'kind' => ['required', 'string', Rule::in(LeadLists::kinds())],
            'name' => ['required', 'string', 'max:80'],
        ]);
        $name = trim($data['name']);

        if ($name === '') {
            throw ValidationException::withMessages([
                'name' => 'Enter a name to add.',
            ]);
        }

        $kind = $data['kind'];

        if (! is_string($kind)) {
            throw ValidationException::withMessages([
                'kind' => 'Choose a list.',
            ]);
        }

        if ($kind === 'source') {
            $catalog = config('meridian.lead_sources');

            if (is_array($catalog)) {
                foreach ($catalog as $key => $label) {
                    $matchesKey = is_string($key) && strcasecmp($key, $name) === 0;
                    $matchesLabel = is_string($label) && strcasecmp($label, $name) === 0;

                    if ($matchesKey || $matchesLabel) {
                        $this->toast($name.' is already a lead source.');

                        return back();
                    }
                }
            }
        }

        $existing = LeadOption::query()->where('kind', $kind)->get()->first(
            fn (LeadOption $option): bool => strcasecmp($option->name, $name) === 0,
        );

        if ($existing instanceof LeadOption) {
            $this->toast($existing->name.' is already in the list.');

            return back();
        }

        LeadOption::query()->create([
            'kind' => $kind,
            'name' => $name,
        ]);
        $this->toast($name.' added.');

        return back();
    }

    private function note(Lead $lead, User $user, string $type, string $body): void
    {
        LeadActivity::query()->create([
            'lead_id' => $lead->id,
            'user_id' => $user->id,
            'type' => $type,
            'body' => $body,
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
