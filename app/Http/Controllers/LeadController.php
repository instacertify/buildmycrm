<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Customer;
use App\Models\CustomerContact;
use App\Models\Lead;
use App\Models\LeadActivity;
use App\Models\User;
use App\Support\ActivityLogger;
use App\Support\Catalog;
use App\Support\DeskLists;
use App\Support\DriveLibrary;
use App\Support\Sequences;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LeadController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $this->authorizeModule('leads');

        return Inertia::render('leads/index', [
            'leads' => Lead::query()->with(['owner:id,name', 'customer:id,brand_name'])->latest()->get(),
            'people' => $this->people(),
            'lists' => [
                'sources' => DeskLists::sources(),
                'services' => DeskLists::services(),
            ],
        ]);
    }

    public function storeOption(Request $request): RedirectResponse
    {
        $this->authorizeModule('leads', true);
        $data = $request->validate([
            'kind' => ['required', 'in:'.DeskLists::SOURCE.','.DeskLists::SERVICE],
            'name' => ['required', 'string', 'max:80'],
        ]);
        $kind = $data['kind'];
        $value = DeskLists::add(is_string($kind) ? $kind : DeskLists::SOURCE, $data['name']);
        $this->toast($value.' is on the list.');

        return back();
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $this->authorizeModule('leads', true);
        $lead = Lead::query()->create($this->validated($request));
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
        $lead->update($this->validated($request, $lead));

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
    private function validated(Request $request, ?Lead $lead = null): array
    {
        return $request->validate([
            'company' => ['required', 'string', 'max:160'],
            'contact_name' => ['required', 'string', 'max:160'],
            'email' => ['nullable', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:40'],
            'source' => ['required', 'string', 'max:80', function (string $attribute, mixed $value, \Closure $fail): void {
                if (! is_string($value) || ! DeskLists::allowsSource($value)) {
                    $fail('Choose a source, or add it if it is missing.');
                }
            }],
            'stage' => ['required', Catalog::in('lead_stages')],
            'estimated_value' => ['required', 'numeric', 'min:0'],
            'owner_id' => ['required', 'exists:users,id'],
            'next_follow_up' => ['nullable', 'date'],
            'city' => ['nullable', 'string', 'max:80'],
            'product_interest' => ['nullable', 'string', 'max:240'],
            'request_category' => ['nullable', 'string', 'max:80'],
            'project_type' => ['nullable', 'string', 'max:120', function (string $attribute, mixed $value, \Closure $fail) use ($lead): void {
                if (! is_string($value) || $value === '') {
                    return;
                }

                if (DeskLists::allowsService($value) || ($lead instanceof Lead && $lead->project_type === $value)) {
                    return;
                }

                $fail('Choose a service, or add it if it is missing.');
            }],
            'whatsapp' => ['nullable', 'string', 'max:40'],
            'notes' => ['nullable', 'string'],
            'lost_reason' => ['nullable', 'string', 'max:240'],
        ]);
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
