<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Activity;
use App\Models\Certification;
use App\Models\DocumentRequest;
use App\Models\Invoice;
use App\Models\Lab;
use App\Models\Lead;
use App\Models\Payment;
use App\Models\Project;
use App\Models\ProjectTask;
use App\Models\Quotation;
use App\Models\QuotationTemplate;
use App\Models\Reminder;
use App\Models\Sample;
use App\Models\Standard;
use App\Models\TestOrder;
use App\Models\User;
use App\Support\DeskAttribution;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    use AuthorizesModules;

    public function index(Request $request): Response
    {
        $user = $this->authorizeModule('dashboard');

        $openStages = ['new', 'qualified', 'scoping', 'quoted'];
        $pipelineValue = (float) Lead::query()->whereIn('stage', $openStages)->sum('estimated_value');
        $openTests = TestOrder::query()->whereNotIn('status', ['closed'])->count();

        $invoices = Invoice::query()->where('status', '!=', 'void')->get();
        $outstanding = $invoices
            ->reject(fn (Invoice $invoice): bool => $invoice->display_status === 'paid')
            ->sum(function (Invoice $invoice): float {
                $balance = (float) $invoice->total - (float) $invoice->amount_paid;

                return $balance > 0 ? $balance : 0.0;
            });
        $overdueCount = $invoices->where('display_status', 'overdue')->count();

        $expiring = Certification::query()
            ->whereNotNull('expires_on')
            ->whereDate('expires_on', '<=', today()->addDays(45)->toDateString())
            ->count();

        $months = [];
        for ($i = 5; $i >= 0; $i--) {
            $start = now()->startOfMonth()->subMonths($i);
            $end = $start->endOfMonth();
            $months[] = [
                'month' => $start->format('M'),
                'invoiced' => (float) Invoice::query()->whereBetween('issue_date', [$start->toDateString(), $end->toDateString()])->sum('total'),
                'collected' => (float) Payment::query()->whereBetween('paid_on', [$start->toDateString(), $end->toDateString()])->sum('amount'),
            ];
        }

        $pipeline = Lead::query()
            ->selectRaw('stage, count(*) as total, coalesce(sum(estimated_value), 0) as value')
            ->groupBy('stage')
            ->get()
            ->map(fn (Lead $lead): array => [
                'stage' => $lead->stage,
                'total' => (int) $lead->getAttribute('total'),
                'value' => (float) $lead->getAttribute('value'),
            ])
            ->values();

        $attention = [];

        Lead::query()
            ->whereNotIn('stage', ['won', 'lost'])
            ->whereDate('next_follow_up', '<=', today())
            ->orderBy('next_follow_up')
            ->limit(5)
            ->get()
            ->each(function (Lead $lead) use (&$attention): void {
                $attention[] = [
                    'kind' => 'Follow-up',
                    'title' => $lead->company,
                    'meta' => 'Due '.$lead->next_follow_up?->format('d M'),
                    'href' => '/leads/'.$lead->id,
                    'tone' => 'rose',
                ];
            });

        TestOrder::query()
            ->with('customer:id,brand_name')
            ->whereNotIn('status', ['issued', 'closed'])
            ->whereDate('due_on', '<=', today()->addDays(5)->toDateString())
            ->orderBy('due_on')
            ->limit(5)
            ->get()
            ->each(function (TestOrder $order) use (&$attention): void {
                $attention[] = [
                    'kind' => 'Testing',
                    'title' => $order->code.' · '.($order->customer->brand_name ?? 'Customer'),
                    'meta' => 'Report due '.$order->due_on?->format('d M'),
                    'href' => '/testing',
                    'tone' => 'amber',
                ];
            });

        Certification::query()
            ->with('customer:id,brand_name')
            ->whereNotNull('expires_on')
            ->whereDate('expires_on', '<=', today()->addDays(45)->toDateString())
            ->orderBy('expires_on')
            ->limit(4)
            ->get()
            ->each(function (Certification $certification) use (&$attention): void {
                $attention[] = [
                    'kind' => $certification->scheme,
                    'title' => ($certification->customer->brand_name ?? 'Customer').' · '.$certification->product,
                    'meta' => 'Expires '.$certification->expires_on?->format('d M Y'),
                    'href' => '/certifications/'.$certification->id,
                    'tone' => 'sky',
                ];
            });

        Sample::query()
            ->with('customer:id,brand_name')
            ->whereNotIn('status', ['reported', 'discarded'])
            ->whereNotNull('expected_on')
            ->whereDate('expected_on', '<=', today()->addDays(7)->toDateString())
            ->orderBy('expected_on')
            ->limit(4)
            ->get()
            ->each(function (Sample $sample) use (&$attention): void {
                $attention[] = [
                    'kind' => 'Sample',
                    'title' => $sample->code.' · '.$sample->customer->brand_name,
                    'meta' => 'Expected '.$sample->expected_on?->format('d M'),
                    'href' => '/samples',
                    'tone' => 'amber',
                ];
            });

        DocumentRequest::query()
            ->with('customer:id,brand_name')
            ->where('status', '!=', 'complete')
            ->whereNotNull('due_on')
            ->whereDate('due_on', '<=', today()->addDays(7)->toDateString())
            ->orderBy('due_on')
            ->limit(4)
            ->get()
            ->each(function (DocumentRequest $request) use (&$attention): void {
                $attention[] = [
                    'kind' => 'Documents',
                    'title' => $request->code.' · '.$request->customer->brand_name,
                    'meta' => 'Due '.$request->due_on?->format('d M'),
                    'href' => '/documents',
                    'tone' => 'sky',
                ];
            });

        $invoices->filter(fn (Invoice $invoice): bool => $invoice->display_status === 'overdue')
            ->take(4)
            ->each(function (Invoice $invoice) use (&$attention): void {
                $attention[] = [
                    'kind' => 'Collection',
                    'title' => $invoice->number,
                    'meta' => 'Due '.$invoice->due_date?->format('d M'),
                    'href' => '/finance',
                    'tone' => 'rose',
                ];
            });

        $labs = Lab::query()
            ->withCount(['testOrders as open_tests_count' => fn ($query) => $query->whereNotIn('status', ['closed'])])
            ->orderByDesc('open_tests_count')
            ->get(['id', 'name', 'city']);

        $reminders = Reminder::query()
            ->where(function ($query) use ($user): void {
                $query->where('user_id', $user->id)->orWhereNull('user_id');
            })
            ->latest()
            ->limit(6)
            ->get();

        $activity = Activity::query()
            ->with(['user:id,name', 'customer:id,brand_name'])
            ->latest()
            ->limit(8)
            ->get();

        $bench = User::query()
            ->orderBy('name')
            ->get(['id', 'name', 'accent', 'title'])
            ->map(function (User $person) {
                $tests = TestOrder::query()
                    ->with(['customer:id,brand_name', 'standard:id,code'])
                    ->where('owner_id', $person->id)
                    ->whereNotIn('status', ['issued', 'closed'])
                    ->orderBy('due_on')
                    ->get()
                    ->map(function (TestOrder $order): array {
                        $standard = $order->standard;

                        return [
                            'id' => $order->id,
                            'title' => $order->code.' · '.($standard instanceof Standard ? $standard->code : 'Test'),
                            'meta' => $order->customer->brand_name,
                            'status' => $order->status,
                            'due' => $order->due_on?->toDateString(),
                        ];
                    })
                    ->all();

                $tasks = ProjectTask::query()
                    ->with('project:id,code,name')
                    ->where('assignee_id', $person->id)
                    ->where('status', '!=', 'done')
                    ->orderBy('due_date')
                    ->limit(4)
                    ->get()
                    ->map(function (ProjectTask $task): array {
                        $project = $task->project;

                        return [
                            'id' => $task->id,
                            'title' => $task->title,
                            'meta' => $project instanceof Project ? $project->code : '',
                            'status' => $task->status,
                            'due' => $task->due_date?->toDateString(),
                            'href' => '/projects/'.$task->project_id,
                        ];
                    })
                    ->all();

                return [
                    'id' => $person->id,
                    'name' => $person->name,
                    'title' => $person->title,
                    'accent' => $person->accent,
                    'tests' => $tests,
                    'tasks' => $tasks,
                ];
            })
            ->filter(fn (array $person): bool => $person['tests'] !== [] || $person['tasks'] !== [])
            ->values();

        return Inertia::render('dashboard', [
            'rates' => $this->rates(),
            'metrics' => [
                'pipeline' => $pipelineValue,
                'open_leads' => Lead::query()->whereIn('stage', $openStages)->count(),
                'open_tests' => $openTests,
                'outstanding' => $outstanding,
                'overdue_invoices' => $overdueCount,
                'expiring_certs' => $expiring,
                'formats' => QuotationTemplate::query()->where('active', true)->count(),
                'open_samples' => Sample::query()->whereNotIn('status', ['reported', 'discarded'])->count(),
                'open_documents' => DocumentRequest::query()->where('status', '!=', 'complete')->count(),
                'website_leads' => Lead::query()->where('source', 'website')->whereIn('stage', $openStages)->count(),
            ],
            'months' => $months,
            'pipeline' => $pipeline,
            'attention' => $attention,
            'labs' => $labs,
            'reminders' => $reminders,
            'activity' => $activity,
            'bench' => $bench,
            'attribution' => app(DeskAttribution::class)->for($user),
            'canDispatch' => in_array($user->role, ['director', 'manager'], true),
        ]);
    }

    /**
     * @return list<array{key: string, label: string, part: float, whole: float, percent: int|null, detail: string, href: string, money: bool}>
     */
    private function rates(): array
    {
        $leads = Lead::query()->count();
        $customersFromLeads = Lead::query()->whereNotNull('customer_id')->count();
        $quotations = Quotation::query()->where('status', '!=', 'draft')->count();
        $accepted = Quotation::query()->where('status', 'accepted')->count();
        $invoiced = (float) Invoice::query()->where('status', '!=', 'void')->sum('total');
        $collected = (float) Invoice::query()->where('status', '!=', 'void')->sum('amount_paid');
        $tests = TestOrder::query()->count();
        $reportedTests = TestOrder::query()->whereIn('status', ['issued', 'closed'])->count();
        $certificates = Certification::query()->count();
        $granted = Certification::query()->whereIn('stage', ['grant', 'surveillance'])->count();
        $documents = DocumentRequest::query()->count();
        $completeDocuments = DocumentRequest::query()->where('status', 'complete')->count();
        $samples = Sample::query()->where('status', '!=', 'discarded')->count();
        $reportedSamples = Sample::query()->where('status', 'reported')->count();
        $projects = Project::query()->count();
        $delivered = Project::query()->where('status', 'delivered')->count();

        return [
            $this->rate('leads', 'Leads to customers', $customersFromLeads, $leads, 'leads became a customer', '/leads', false),
            $this->rate('quotes', 'Quotations accepted', $accepted, $quotations, 'quotations were accepted', '/quotations', false),
            $this->rate('collections', 'Invoices collected', $collected, $invoiced, 'collected', '/finance', true),
            $this->rate('tests', 'Tests reported', $reportedTests, $tests, 'tests have a report', '/testing', false),
            $this->rate('certificates', 'Certificates granted', $granted, $certificates, 'files are granted', '/certifications', false),
            $this->rate('documents', 'Documents complete', $completeDocuments, $documents, 'requests are complete', '/documents', false),
            $this->rate('samples', 'Samples reported', $reportedSamples, $samples, 'samples have a report', '/samples', false),
            $this->rate('projects', 'Projects delivered', $delivered, $projects, 'projects are delivered', '/projects', false),
        ];
    }

    /**
     * @return array{key: string, label: string, part: float, whole: float, percent: int|null, detail: string, href: string, money: bool}
     */
    private function rate(string $key, string $label, int|float $part, int|float $whole, string $detail, string $href, bool $money): array
    {
        $partValue = (float) $part;
        $wholeValue = (float) $whole;

        return [
            'key' => $key,
            'label' => $label,
            'part' => $partValue,
            'whole' => $wholeValue,
            'percent' => $wholeValue > 0 ? (int) round(($partValue / $wholeValue) * 100) : null,
            'detail' => $detail,
            'href' => $href,
            'money' => $money,
        ];
    }
}
