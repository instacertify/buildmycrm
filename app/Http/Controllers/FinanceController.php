<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Customer;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\Lead;
use App\Models\Payment;
use App\Models\Project;
use App\Models\Quotation;
use App\Models\QuotationTemplate;
use App\Models\WorkCategory;
use App\Services\QuoteWriter;
use App\Services\ZohoBooks;
use App\Support\ActivityLogger;
use App\Support\AmountInWords;
use App\Support\Catalog;
use App\Support\DriveLibrary;
use App\Support\IndianGst;
use App\Support\Money;
use App\Support\PriceBook;
use App\Support\Sequences;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class FinanceController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $this->authorizeModule('finance');

        $invoices = Invoice::query()->with('customer:id,brand_name')->latest('issue_date')->get();
        $outstanding = $invoices
            ->reject(fn (Invoice $invoice): bool => in_array($invoice->display_status, ['paid', 'void'], true))
            ->sum(function (Invoice $invoice): float {
                $balance = (float) $invoice->total - (float) $invoice->amount_paid;

                return $balance > 0 ? $balance : 0.0;
            });

        return Inertia::render('finance/index', [
            'quotations' => Quotation::query()->with('customer:id,brand_name')->latest('issue_date')->get(),
            'invoices' => $invoices,
            'payments' => Payment::query()->with(['customer:id,brand_name', 'invoice:id,number'])->latest('paid_on')->limit(20)->get(),
            'summary' => [
                'outstanding' => $outstanding,
                'overdue' => $invoices->where('display_status', 'overdue')->count(),
                'collected_month' => (float) Payment::query()->whereBetween('paid_on', [now()->startOfMonth()->toDateString(), now()->endOfMonth()->toDateString()])->sum('amount'),
                'gst' => $this->outputGst(),
            ],
        ]);
    }

    public function quotations(): Response
    {
        $this->authorizeModule('finance');

        return Inertia::render('quotations/index', [
            'quotations' => Quotation::query()
                ->with(['customer:id,brand_name', 'project:id,code,name', 'owner:id,name'])
                ->latest('issue_date')
                ->latest('id')
                ->get()
                ->map(fn (Quotation $quote): array => [
                    'id' => $quote->id,
                    'number' => $quote->number,
                    'status' => $quote->status,
                    'subject' => $quote->subject,
                    'service_name' => $quote->service_name,
                    'timeline' => $quote->timeline,
                    'issue_date' => $quote->issue_date->toDateString(),
                    'valid_until' => $quote->valid_until->toDateString(),
                    'total' => $quote->total,
                    'currency' => $quote->currency,
                    'customer_id' => $quote->customer_id,
                    'customer' => $quote->customer?->brand_name,
                    'project_id' => $quote->project_id,
                    'project_code' => $quote->project?->code,
                    'owner' => $quote->owner?->name,
                    'editable' => in_array($quote->status, ['draft', 'sent', 'revision'], true),
                    'share_url' => $this->shareUrl($quote),
                    'decision_note' => $quote->decision_note,
                ])
                ->all(),
        ]);
    }

    public function createQuote(Request $request): Response
    {
        $user = $this->authorizeModule('finance', true);
        $template = QuotationTemplate::query()->find($request->integer('template'));
        $lead = Lead::query()->find($request->integer('lead'));
        $project = Project::query()->find($request->integer('project'));
        $customerId = $request->integer('customer')
            ?: ($project instanceof Project ? $project->customer_id : null)
            ?: ($lead instanceof Lead ? $lead->customer_id : null);

        return Inertia::render('finance/quote', [
            'quotation' => null,
            'template' => $template instanceof QuotationTemplate ? $this->templatePayload($template) : null,
            'templates' => $this->templateCatalog(),
            'defaults' => [
                'customer_id' => $customerId,
                'project_id' => $project instanceof Project ? $project->id : null,
                'lead_id' => $lead instanceof Lead ? $lead->id : null,
                'subject' => $lead instanceof Lead && is_string($lead->product_interest) && trim($lead->product_interest) !== ''
                    ? trim($lead->product_interest)
                    : ($project instanceof Project ? $project->name : null),
            ],
            'customers' => $this->customers(),
            'projects' => Project::query()->get(['id', 'code', 'name', 'customer_id']),
            'offers' => $this->offers(),
            'categories' => $this->workCategories(),
            'director' => $user->role === 'director',
            'words' => AmountInWords::rupees(0),
        ]);
    }

    public function storeQuote(Request $request, QuoteWriter $writer): RedirectResponse
    {
        $user = $this->authorizeModule('finance', true);
        $quotation = $writer->save(null, $this->quotePayload($request), $user);
        ActivityLogger::log((int) $quotation->customer_id, 'finance', 'Quotation '.$quotation->number.' drafted for '.Money::inr((float) $quotation->total).'.', $quotation);
        $this->toast('Quotation saved. The letterhead is ready.');

        return redirect()->route('quotations.edit', $quotation);
    }

    public function editQuote(Quotation $quotation): Response
    {
        $user = $this->authorizeModule('finance');
        $quotation->load(['items.standard:id,code,title', 'items.lab:id,name', 'customer', 'owner:id,name', 'project:id,code,name', 'lead:id,company,stage']);

        return Inertia::render('finance/quote', [
            'quotation' => $quotation,
            'templates' => $this->templateCatalog(),
            'customers' => $this->customers(),
            'projects' => Project::query()->get(['id', 'code', 'name', 'customer_id']),
            'offers' => $this->offers(),
            'categories' => $this->workCategories(),
            'director' => $user->role === 'director',
            'words' => AmountInWords::rupees((float) $quotation->total),
            'shareUrl' => $this->shareUrl($quotation),
            'locked' => $this->locked($quotation),
        ]);
    }

    public function updateQuote(Request $request, Quotation $quotation, QuoteWriter $writer): RedirectResponse
    {
        $user = $this->authorizeModule('finance', true);

        if ($this->locked($quotation)) {
            throw ValidationException::withMessages([
                'status' => 'This quotation has already been accepted or disapproved.',
            ]);
        }

        $writer->save($quotation, $this->quotePayload($request), $user);
        $this->toast('Quotation updated.');

        return back();
    }

    public function invoicePdf(Invoice $invoice): HttpResponse
    {
        $this->authorizeModule('finance');
        $invoice->loadMissing(['customer', 'items']);

        return Pdf::loadView('pdf.invoice', [
            'invoice' => $invoice,
            'firm' => config('meridian.firm'),
            'words' => AmountInWords::rupees((float) $invoice->total),
            'state_tax' => IndianGst::stateTaxLabel($invoice->gst_code),
        ])->setPaper('a4')->download($invoice->number.'.pdf');
    }

    public function pdf(Request $request, Quotation $quotation): HttpResponse
    {
        $this->authorizeModule('finance');
        $pdf = Pdf::loadView('pdf.quotation', $this->pdfData($quotation))->setPaper('a4');

        if ($request->boolean('inline')) {
            return $pdf->stream($quotation->number.'.pdf');
        }

        return $pdf->download($quotation->number.'.pdf');
    }

    public function share(Quotation $quotation): RedirectResponse
    {
        $this->authorizeModule('finance', true);

        $again = $quotation->status === 'revision';
        $quotation->forceFill([
            'share_token' => is_string($quotation->share_token) && $quotation->share_token !== ''
                ? $quotation->share_token
                : Str::random(48),
            'shared_at' => now(),
            'status' => in_array($quotation->status, ['draft', 'revision'], true) ? 'sent' : $quotation->status,
            'decision_note' => $again ? null : $quotation->decision_note,
            'decided_at' => $again ? null : $quotation->decided_at,
        ])->save();
        ActivityLogger::log((int) $quotation->customer_id, 'finance', 'Quotation '.$quotation->number.' shared with the customer.', $quotation);
        $this->toast('Share link is ready. The customer can accept it or ask for a revision.');

        return back();
    }

    public function updateStatus(Request $request, Quotation $quotation): RedirectResponse
    {
        $this->authorizeModule('finance', true);

        if ($this->locked($quotation)) {
            throw ValidationException::withMessages([
                'status' => 'This quotation has already been accepted or disapproved.',
            ]);
        }

        $data = $request->validate([
            'status' => ['required', Catalog::in('quote_statuses')],
        ]);

        $quotation->update(['status' => $data['status']]);
        ActivityLogger::log((int) $quotation->customer_id, 'finance', 'Quotation '.$quotation->number.' moved to '.$data['status'].'.', $quotation);
        $this->toast('Quotation status updated.');

        return back();
    }

    public function projectFromQuote(Quotation $quotation): RedirectResponse
    {
        $user = $this->authorizeModule('projects', true);
        $quotation->loadMissing(['items', 'project']);

        if ($quotation->project instanceof Project) {
            return redirect()->route('projects.show', $quotation->project);
        }

        $project = Project::query()->create([
            'customer_id' => $quotation->customer_id,
            'code' => Sequences::next('PRJ', Project::class, 'code'),
            'name' => $quotation->subject,
            'summary' => $quotation->notes ?: ('Opened from quotation '.$quotation->number.'.'),
            'status' => 'initiated',
            'priority' => 'medium',
            'health' => 'on_track',
            'owner_id' => $quotation->owner_id ?? $user->id,
            'work_category_id' => $quotation->work_category_id,
            'start_date' => today(),
        ]);

        foreach ($quotation->items as $index => $item) {
            $project->tasks()->create([
                'title' => Str::limit($item->description, 175),
                'status' => 'todo',
                'priority' => 'medium',
                'assignee_id' => $project->owner_id,
                'sort' => $index + 1,
            ]);
        }

        $quotation->forceFill(['project_id' => $project->id])->save();
        ActivityLogger::log((int) $quotation->customer_id, 'project', 'Project '.$project->code.' opened from quotation '.$quotation->number.'.', $project);
        $this->toast('Project '.$project->code.' opened from quotation.');

        return redirect()->route('projects.show', $project);
    }

    public function fileQuote(Quotation $quotation): RedirectResponse
    {
        $user = $this->authorizeModule('finance', true);
        $quotation->load('customer');
        $binary = Pdf::loadView('pdf.quotation', $this->pdfData($quotation))->setPaper('a4')->output();
        abort_unless($quotation->customer instanceof Customer, 404);

        DriveLibrary::put(
            $quotation->customer,
            'Quotations',
            $quotation->number.'.pdf',
            $binary,
            'application/pdf',
            $user->id,
        );
        ActivityLogger::log($quotation->customer_id, 'drive', 'Letterhead '.$quotation->number.'.pdf filed on the customer drive.', $quotation);
        $this->toast('PDF filed in the customer drive.');

        return back();
    }

    public function zohoEstimate(Quotation $quotation, ZohoBooks $zoho): RedirectResponse
    {
        $this->authorizeModule('finance', true);

        if (! $zoho->configured()) {
            $this->toast('Zoho Books is not connected yet. Add the organization id and refresh token.', 'warning');

            return back();
        }

        try {
            $zoho->pushEstimate($quotation);
        } catch (RuntimeException $exception) {
            $this->toast($exception->getMessage(), 'error');

            return back();
        }

        $quotation->refresh();
        $this->toast('Quotation is in Zoho Books as '.$quotation->zoho_estimate_number.'.');

        return back();
    }

    public function proformaFromQuote(Quotation $quotation, ZohoBooks $zoho): RedirectResponse
    {
        $this->authorizeModule('finance', true);

        return $this->bill($quotation, 'proforma', $zoho, false);
    }

    public function invoiceFromQuote(Quotation $quotation, ZohoBooks $zoho): RedirectResponse
    {
        $this->authorizeModule('finance', true);

        return $this->bill($quotation, 'tax', $zoho, true);
    }

    public function syncBooks(ZohoBooks $zoho): RedirectResponse
    {
        $this->authorizeModule('finance', true);

        if (! $zoho->configured()) {
            $this->toast('Connect Zoho Books before syncing billing.', 'error');

            return back();
        }

        try {
            $count = $zoho->sync();
        } catch (RuntimeException $exception) {
            $this->toast($exception->getMessage(), 'error');

            return back();
        }

        $this->toast('Synced '.$count.' billing records from Zoho Books.');

        return back();
    }

    public function storePayment(Request $request, ZohoBooks $zoho): RedirectResponse
    {
        $user = $this->authorizeModule('finance', true);
        $data = $request->validate([
            'invoice_id' => ['required', 'exists:invoices,id'],
            'amount' => ['required', 'numeric', 'min:0'],
            'tds_amount' => ['nullable', 'numeric', 'min:0'],
            'method' => ['required', Catalog::in('payment_methods')],
            'reference' => ['nullable', 'string', 'max:80'],
            'paid_on' => ['required', 'date'],
        ]);

        $invoice = Invoice::query()->findOrFail($request->integer('invoice_id'));

        if (! $zoho->configured() || ! is_string($invoice->zoho_invoice_id) || $invoice->zoho_invoice_id === '') {
            $this->toast('Receipts are recorded in Zoho Books. This invoice has to be billed there first.', 'error');

            return back();
        }

        $bank = round((float) $data['amount'], 2);
        $tds = round((float) ($data['tds_amount'] ?? 0), 2);
        $applied = round($bank + $tds, 2);
        $remaining = round((float) $invoice->total - (float) $invoice->amount_paid, 2);
        abort_if($applied <= 0, 422, 'Enter the amount received or the TDS deducted.');
        abort_if($applied - $remaining > 0.05, 422, 'Receipt plus TDS is larger than the balance.');

        $payment = Payment::query()->create([
            'invoice_id' => $invoice->id,
            'customer_id' => $invoice->customer_id,
            'amount' => $bank,
            'tds_amount' => $tds,
            'tds_section' => $tds > 0 ? '194J' : null,
            'method' => $data['method'],
            'reference' => $data['reference'] ?? null,
            'paid_on' => $data['paid_on'],
            'recorded_by' => $user->id,
        ]);

        try {
            $zoho->recordPayment($invoice, $payment);
        } catch (RuntimeException $exception) {
            $payment->delete();
            $this->toast($exception->getMessage(), 'error');

            return back();
        }

        ActivityLogger::log($invoice->customer_id, 'finance', 'Payment of '.Money::inr((float) $data['amount']).' recorded in Zoho Books on '.$invoice->number.'.');
        $this->toast('Payment sent to Zoho Books.');

        return back();
    }

    private function bill(Quotation $quotation, string $kind, ZohoBooks $zoho, bool $toFinance): RedirectResponse
    {
        if (! $zoho->configured()) {
            $this->toast('Billing runs in Zoho Books. Connect the organization before raising this document.', 'error');

            return back();
        }

        try {
            $invoice = $this->raiseFromQuote($quotation, $kind, $zoho);
        } catch (RuntimeException $exception) {
            $this->toast($exception->getMessage(), 'error');

            return back();
        }

        $label = $kind === 'proforma' ? 'Proforma' : 'Invoice';
        $this->toast($label.' '.$invoice->number.' billed in Zoho Books.');

        return $toFinance ? redirect()->route('finance.index') : back();
    }

    private function raiseFromQuote(Quotation $quotation, string $kind, ZohoBooks $zoho): Invoice
    {
        $quotation->loadMissing('items');
        $proforma = $kind === 'proforma';
        $invoice = Invoice::query()->create([
            'number' => Sequences::next($proforma ? 'PI' : 'INV', Invoice::class, 'number', true),
            'kind' => $kind,
            'customer_id' => $quotation->customer_id,
            'quotation_id' => $quotation->id,
            'status' => 'issued',
            'issue_date' => today(),
            'due_date' => today()->addDays(15),
            'subtotal' => $this->toInr($quotation->subtotal, $quotation),
            'tax_amount' => $this->toInr($quotation->tax_amount, $quotation),
            'total' => $this->toInr($quotation->total, $quotation),
            'amount_paid' => 0,
            'place_of_supply' => $quotation->place_of_supply,
            'gst_code' => $quotation->gst_code,
            'supply_kind' => $quotation->supply_kind,
            'cgst_rate' => $quotation->cgst_rate,
            'sgst_rate' => $quotation->sgst_rate,
            'igst_rate' => $quotation->igst_rate,
            'cgst_amount' => $this->toInr($quotation->cgst_amount, $quotation),
            'sgst_amount' => $this->toInr($quotation->sgst_amount, $quotation),
            'igst_amount' => $this->toInr($quotation->igst_amount, $quotation),
            'notes' => ($proforma ? 'Proforma' : 'Tax invoice').' raised from '.$quotation->number.'.'.$this->currencyNote($quotation),
        ]);

        foreach ($quotation->items as $item) {
            InvoiceItem::query()->create([
                'invoice_id' => $invoice->id,
                'description' => $item->description,
                'sac' => $item->sac !== '' ? $item->sac : IndianGst::sac(),
                'qty' => $item->qty,
                'unit_price' => $this->toInr($item->unit_price, $quotation),
                'amount' => $this->toInr($item->amount, $quotation),
                'sort' => $item->sort,
            ]);
        }

        try {
            $zoho->pushInvoice($invoice);
        } catch (RuntimeException $exception) {
            $invoice->items()->delete();
            $invoice->delete();

            throw $exception;
        }

        if (! $proforma && ($quotation->status === 'draft' || $quotation->status === 'sent' || $quotation->status === 'revision')) {
            $quotation->update(['status' => 'accepted']);
        }

        $invoice->refresh();
        ActivityLogger::log($quotation->customer_id, 'finance', ($proforma ? 'Proforma ' : 'Invoice ').$invoice->number.' billed in Zoho Books from '.$quotation->number.'.', $invoice);

        return $invoice;
    }

    private function toInr(float|int|string|null $amount, Quotation $quotation): float
    {
        $value = (float) $amount;
        $rate = (float) ($quotation->exchange_rate ?: 1);

        if ($quotation->currency === 'INR' || $quotation->currency === '') {
            return round($value, 2);
        }

        return round($value * ($rate > 0 ? $rate : 1), 2);
    }

    private function currencyNote(Quotation $quotation): string
    {
        if ($quotation->currency === 'INR' || $quotation->currency === '') {
            return '';
        }

        return ' Quoted in '.$quotation->currency.' at 1 '.$quotation->currency.' = ₹'.number_format((float) $quotation->exchange_rate, 4).'. Amounts on this invoice are in INR.';
    }

    /**
     * @return array<string, mixed>
     */
    private function quotePayload(Request $request): array
    {
        return $request->validate([
            'customer_id' => ['required', 'exists:customers,id'],
            'project_id' => ['nullable', 'exists:projects,id'],
            'quotation_template_id' => ['nullable', 'exists:quotation_templates,id'],
            'lead_id' => ['nullable', 'exists:leads,id'],
            'status' => ['required', Catalog::in('quote_statuses')],
            'issue_date' => ['required', 'date'],
            'valid_until' => ['required', 'date', 'after_or_equal:issue_date'],
            'work_category_id' => ['nullable', 'exists:work_categories,id'],
            'currency' => ['nullable', 'string', 'size:3'],
            'subject' => ['required', 'string', 'max:180'],
            'service_name' => ['nullable', 'string', 'max:180'],
            'certification_type' => ['nullable', 'string', 'max:80'],
            'services' => ['nullable', 'array'],
            'services.*.section' => ['required', 'string', 'in:testing,consulting,renewal,other'],
            'services.*.name' => ['required', 'string', 'max:80'],
            'timeline' => ['nullable', 'string', 'max:120'],
            'sections' => ['nullable', 'array'],
            'sections.*' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
            'terms' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.description' => ['required', 'string', 'max:240'],
            'items.*.destination' => ['nullable', 'string', 'max:80'],
            'items.*.category' => ['nullable', 'string', 'max:40'],
            'items.*.standard_id' => ['nullable', 'exists:standards,id'],
            'items.*.lab_id' => ['nullable', 'exists:labs,id'],
            'items.*.qty' => ['required', 'numeric', 'min:0.01'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
            'items.*.tat_days' => ['nullable', 'integer', 'min:0', 'max:180'],
        ]);
    }

    /**
     * Category names only. The hourly rate never leaves the project page, and only for a director.
     *
     * @return list<array{id: int, name: string}>
     */
    private function workCategories(): array
    {
        $rows = WorkCategory::query()
            ->where('active', true)
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (WorkCategory $category): array => [
                'id' => $category->id,
                'name' => $category->name,
            ])
            ->all();

        return array_values($rows);
    }

    private function locked(Quotation $quotation): bool
    {
        return in_array($quotation->status, ['accepted', 'declined'], true);
    }

    private function shareUrl(Quotation $quotation): ?string
    {
        if (! is_string($quotation->share_token) || $quotation->share_token === '') {
            return null;
        }

        return url('/q/'.$quotation->share_token);
    }

    /**
     * @return array<string, mixed>
     */
    private function pdfData(Quotation $quotation): array
    {
        $quotation->loadMissing(['customer', 'items.standard', 'items.lab', 'owner']);

        return [
            'quotation' => $quotation,
            'firm' => config('meridian.firm'),
            'words' => AmountInWords::rupees((float) $quotation->total),
            'state_tax' => IndianGst::stateTaxLabel($quotation->gst_code),
        ];
    }

    /**
     * @return array{taxable: float, output: float, cgst: float, sgst: float, igst: float}
     */
    private function outputGst(): array
    {
        $invoices = Invoice::query()
            ->whereBetween('issue_date', [now()->startOfMonth()->toDateString(), now()->endOfMonth()->toDateString()])
            ->get(['subtotal', 'tax_amount', 'cgst_amount', 'sgst_amount', 'igst_amount']);
        $output = 0.0;

        foreach ($invoices as $invoice) {
            $split = (float) $invoice->cgst_amount + (float) $invoice->sgst_amount + (float) $invoice->igst_amount;
            $output += $split > 0 ? $split : (float) $invoice->tax_amount;
        }

        return [
            'taxable' => round((float) $invoices->sum('subtotal'), 2),
            'output' => round($output, 2),
            'cgst' => round((float) $invoices->sum('cgst_amount'), 2),
            'sgst' => round((float) $invoices->sum('sgst_amount'), 2),
            'igst' => round((float) $invoices->sum('igst_amount'), 2),
        ];
    }

    /**
     * @return Collection<int, Customer>
     */
    private function customers(): Collection
    {
        return Customer::query()->orderBy('brand_name')->get([
            'id', 'brand_name', 'legal_name', 'gstin', 'address_line', 'city', 'state', 'pin',
        ]);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function templateCatalog(): array
    {
        return array_values(
            QuotationTemplate::query()
                ->where('active', true)
                ->orderBy('kind')
                ->orderBy('name')
                ->get()
                ->map(fn (QuotationTemplate $template): array => $this->templatePayload($template))
                ->all(),
        );
    }

    /**
     * @return array{
     *     id: int,
     *     name: string,
     *     kind: string,
     *     family: string|null,
     *     service_name: string|null,
     *     certification_type: string|null,
     *     standard: string|null,
     *     timeline: string|null,
     *     validity_days: int|null,
     *     subject: string,
     *     notes: string,
     *     sections: array<string, string>,
     *     items: list<array{description: string, destination: string, category: string, qty: float, unit_price: float, tat_days: int}>
     * }
     */
    private function templatePayload(QuotationTemplate $template): array
    {
        $items = [];

        foreach ($template->cost_lines as $line) {
            if (! empty($line['exclude'])) {
                continue;
            }
            $description = $line['particulars'] ?? $line['description'] ?? null;
            if (! is_string($description) || trim($description) === '') {
                continue;
            }
            $qty = $line['qty'] ?? 1;
            $price = $line['unit_price'] ?? 0;
            $destination = is_string($line['destination'] ?? null) && trim($line['destination']) !== ''
                ? trim($line['destination'])
                : 'Payable to Instacertify';
            $items[] = [
                'description' => trim($description),
                'destination' => $destination,
                'category' => 'cost',
                'qty' => is_numeric($qty) && (float) $qty > 0 ? (float) $qty : 1.0,
                'unit_price' => is_numeric($price) ? (float) $price : 0.0,
                'tat_days' => 0,
            ];
        }

        foreach ($template->test_lines as $line) {
            $description = $line['test_name'] ?? $line['description'] ?? $line['standard'] ?? null;
            if (! is_string($description) || trim($description) === '') {
                continue;
            }
            $qty = $line['samples'] ?? $line['qty'] ?? 1;
            $price = $line['unit_price'] ?? 0;
            $items[] = [
                'description' => trim($description),
                'destination' => 'Payable to Laboratory',
                'category' => 'test',
                'qty' => is_numeric($qty) && (float) $qty > 0 ? (float) $qty : 1.0,
                'unit_price' => is_numeric($price) ? (float) $price : 0.0,
                'tat_days' => 0,
            ];
        }

        if ($items === []) {
            $items[] = [
                'description' => $template->name,
                'destination' => 'Payable to Instacertify',
                'category' => 'cost',
                'qty' => 1.0,
                'unit_price' => 0.0,
                'tat_days' => 0,
            ];
        }

        $sections = [];

        foreach ($template->sections as $key => $raw) {
            if ($key === 'subject') {
                continue;
            }

            $plain = $this->plainText($raw);

            if ($plain !== '') {
                $sections[$key] = $plain;
            }
        }

        $notes = trim(implode(' · ', array_filter([$template->family, $template->standard, $template->timeline])));

        return [
            'id' => $template->id,
            'name' => $template->name,
            'kind' => $template->kind,
            'family' => $template->family,
            'service_name' => $template->service_name,
            'certification_type' => $template->certification_type,
            'standard' => $template->standard,
            'timeline' => $template->timeline,
            'validity_days' => $template->validity_days,
            'subject' => $template->service_name ?: $template->name,
            'notes' => $notes !== '' ? $notes : 'Priced from the quotation library.',
            'sections' => $sections,
            'items' => $items,
        ];
    }

    private function plainText(string $html): string
    {
        $withBreaks = preg_replace('/<\/(p|div|li|tr|h[1-6])>|<br\s*\/?>/i', "\n", $html);
        $text = html_entity_decode(strip_tags((string) $withBreaks), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $lines = array_values(array_filter(
            array_map(static fn (string $line): string => trim((string) preg_replace('/\s+/', ' ', $line)), explode("\n", $text)),
            static fn (string $line): bool => $line !== '',
        ));

        return implode("\n", $lines);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function offers(): array
    {
        return PriceBook::offers();
    }
}
