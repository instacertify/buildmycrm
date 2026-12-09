<?php

namespace Tests\Feature;

use App\Models\Activity;
use App\Models\Certification;
use App\Models\Customer;
use App\Models\DocumentRequest;
use App\Models\DocumentRequestItem;
use App\Models\DriveNode;
use App\Models\Invoice;
use App\Models\JournalLine;
use App\Models\Lab;
use App\Models\LabPrice;
use App\Models\Lead;
use App\Models\Payment;
use App\Models\Project;
use App\Models\Quotation;
use App\Models\QuotationTemplate;
use App\Models\Reminder;
use App\Models\Sample;
use App\Models\SampleMovement;
use App\Models\SeoEntry;
use App\Models\Standard;
use App\Models\TestOrder;
use App\Models\User;
use App\Models\WorkCategory;
use App\Support\AmountInWords;
use App\Support\DriveLibrary;
use App\Support\PriceBook;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class MeridianOperationsTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_director_can_open_a_lead_and_finance_cannot(): void
    {
        $director = User::factory()->create(['role' => 'director']);
        $finance = User::factory()->create(['role' => 'finance']);

        $this->actingAs($director)->post(route('leads.store'), [
            'company' => 'Sable Appliances',
            'contact_name' => 'Anika Rao',
            'email' => 'anika@sable.test',
            'source' => 'referral',
            'stage' => 'qualified',
            'estimated_value' => 180000,
            'owner_id' => $director->id,
            'city' => 'Gurugram',
        ])->assertRedirect();

        $this->assertDatabaseHas('leads', ['company' => 'Sable Appliances', 'stage' => 'qualified']);

        $this->actingAs($finance)->post(route('leads.store'), [
            'company' => 'Blocked',
            'contact_name' => 'Nobody',
            'source' => 'inbound',
            'stage' => 'new',
            'estimated_value' => 1,
            'owner_id' => $finance->id,
        ])->assertForbidden();
    }

    public function test_a_quotation_carries_gst_and_downloads_as_a_letterhead_pdf(): void
    {
        $finance = User::factory()->create(['role' => 'finance']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-001',
            'legal_name' => 'Sable Appliances Private Limited',
            'brand_name' => 'Sable',
            'status' => 'active',
            'city' => 'Gurugram',
        ]);

        $this->actingAs($finance)->post(route('quotations.store'), [
            'customer_id' => $customer->id,
            'status' => 'draft',
            'issue_date' => '2026-12-01',
            'valid_until' => '2026-12-31',
            'subject' => 'Ceiling fan safety testing',
            'items' => [[
                'description' => 'IS 302-2-80 safety test',
                'qty' => 2,
                'unit_price' => 12500,
                'tat_days' => 12,
            ], [
                'description' => 'Coordination',
                'qty' => 1,
                'unit_price' => 4000,
                'tat_days' => 0,
            ]],
        ])->assertRedirect();

        $quotation = Quotation::query()->firstOrFail();
        $this->assertSame('29000.00', $quotation->subtotal);
        $this->assertSame('5220.00', $quotation->tax_amount);
        $this->assertSame('34220.00', $quotation->total);
        $this->assertSame('intra', $quotation->supply_kind);
        $this->assertSame('2610.00', $quotation->cgst_amount);
        $this->assertSame('2610.00', $quotation->sgst_amount);

        $html = view('pdf.quotation', [
            'quotation' => $quotation->load('customer', 'items', 'owner'),
            'firm' => config('meridian.firm'),
            'words' => AmountInWords::rupees((float) $quotation->total),
        ])->render();

        $this->assertStringContainsString('Instacertify Labs Private Limited', $html);
        $this->assertStringContainsString('CGST', $html);
        $this->assertStringContainsString('₹34,220.00', $html);
        $this->assertStringContainsString('Thirty four thousand two hundred twenty rupees only', $html);

        $pdf = $this->actingAs($finance)->get(route('quotations.pdf', $quotation));
        $pdf->assertOk();
        $this->assertStringStartsWith('application/pdf', (string) $pdf->headers->get('content-type'));
        $this->assertStringStartsWith('%PDF', $pdf->getContent());

        $this->actingAs($finance)->post(route('quotations.file', $quotation))->assertRedirect();
        $this->assertDatabaseHas('drive_nodes', [
            'customer_id' => $customer->id,
            'name' => $quotation->number.'.pdf',
            'kind' => 'file',
        ]);
    }

    public function test_an_inter_state_invoice_posts_a_balanced_ledger_and_tds_clears_the_debtor(): void
    {
        $finance = User::factory()->create(['role' => 'finance']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-090',
            'legal_name' => 'Harbour Lighting Private Limited',
            'brand_name' => 'Harbour',
            'gstin' => '27AALCS9104Q1Z6',
            'state' => 'Maharashtra',
            'status' => 'active',
        ]);

        $this->actingAs($finance)->post(route('quotations.store'), [
            'customer_id' => $customer->id,
            'status' => 'accepted',
            'issue_date' => '2026-12-01',
            'valid_until' => '2026-12-31',
            'subject' => 'Safety testing',
            'items' => [[
                'description' => 'IS 302 safety',
                'qty' => 1,
                'unit_price' => 10000,
                'tat_days' => 5,
            ]],
        ])->assertRedirect();

        $quotation = Quotation::query()->firstOrFail();
        $this->assertSame('inter', $quotation->supply_kind);
        $this->assertSame('1800.00', $quotation->igst_amount);
        $this->assertSame('11800.00', $quotation->total);

        config([
            'services.zoho_books.organization_id' => '',
            'services.zoho_books.client_id' => '',
            'services.zoho_books.client_secret' => '',
            'services.zoho_books.refresh_token' => '',
        ]);
        $this->actingAs($finance)->post(route('quotations.invoice', $quotation))->assertRedirect();
        $this->assertSame(0, Invoice::query()->count());

        config([
            'services.zoho_books.organization_id' => 'org-1',
            'services.zoho_books.client_id' => 'client',
            'services.zoho_books.client_secret' => 'secret',
            'services.zoho_books.refresh_token' => 'refresh',
            'services.zoho_books.dc' => 'in',
        ]);
        Http::fake(function ($request) {
            $url = $request->url();

            if (str_contains($url, 'oauth/v2/token')) {
                return Http::response(['access_token' => 'token-1']);
            }

            if (str_contains($url, '/contacts') && $request->method() === 'GET') {
                return Http::response(['contacts' => []]);
            }

            if (str_contains($url, '/contacts')) {
                return Http::response(['contact' => ['contact_id' => 'contact-harbour']]);
            }

            if (str_contains($url, '/customerpayments')) {
                return Http::response(['payment' => ['payment_id' => 'pay-1']]);
            }

            if (str_contains($url, '/invoices/inv-harbour')) {
                return Http::response(['invoice' => [
                    'invoice_id' => 'inv-harbour',
                    'invoice_number' => 'INV-HARBOUR',
                    'total' => 11800,
                    'balance' => 0,
                    'status' => 'paid',
                ]]);
            }

            if (str_contains($url, '/invoices')) {
                return Http::response(['invoice' => [
                    'invoice_id' => 'inv-harbour',
                    'invoice_number' => 'INV-HARBOUR',
                    'total' => 11800,
                    'balance' => 11800,
                    'status' => 'sent',
                ]]);
            }

            return Http::response(['message' => 'Unexpected '.$url], 500);
        });

        $this->actingAs($finance)->post(route('quotations.invoice', $quotation))->assertRedirect();
        $invoice = Invoice::query()->firstOrFail();
        $this->assertSame('inv-harbour', $invoice->zoho_invoice_id);

        $pdf = $this->actingAs($finance)->get(route('invoices.pdf', $invoice));
        $pdf->assertOk();
        $this->assertStringStartsWith('%PDF', $pdf->getContent());

        $this->actingAs($finance)->post(route('payments.store'), [
            'invoice_id' => $invoice->id,
            'amount' => 10800,
            'tds_amount' => 1000,
            'method' => 'neft',
            'reference' => 'UTR194J',
            'paid_on' => '2026-12-02',
        ])->assertRedirect();

        $invoice->refresh();
        $this->assertSame('paid', $invoice->status);
        $this->assertSame('11800.00', $invoice->amount_paid);
        $this->assertSame('pay-1', Payment::query()->value('zoho_payment_id'));
        $this->assertSame(0, JournalLine::query()->count());
    }

    public function test_customer_drive_stores_an_uploaded_file(): void
    {
        Storage::fake('local');
        $consultant = User::factory()->create(['role' => 'consultant']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-002',
            'legal_name' => 'Northwind Electronics',
            'brand_name' => 'Northwind',
            'status' => 'onboarding',
        ]);
        $folder = DriveLibrary::folder($customer, 'Contracts');

        $this->actingAs($consultant)->post(route('drive.files.store', $customer), [
            'folder_id' => $folder->id,
            'file' => UploadedFile::fake()->create('scope.pdf', 24, 'application/pdf'),
        ])->assertRedirect();

        $node = DriveNode::query()->where('kind', 'file')->where('name', 'scope.pdf')->first();
        $this->assertInstanceOf(DriveNode::class, $node);
        $this->assertSame($folder->id, $node->parent_id);
        $this->assertTrue(Storage::disk('local')->exists((string) $node->disk_path));
    }

    public function test_price_book_records_which_lab_tests_a_standard_and_blocks_unknown_pairs(): void
    {
        $coordinator = User::factory()->create(['role' => 'lab_coordinator']);
        $consultant = User::factory()->create(['role' => 'consultant']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-003',
            'legal_name' => 'Harbour Lighting',
            'brand_name' => 'Harbour',
            'status' => 'active',
        ]);
        $lab = Lab::query()->create(['name' => 'Bay Test House', 'code' => 'BTH', 'city' => 'Chennai', 'active' => true]);
        $other = Lab::query()->create(['name' => 'Inland Meters', 'code' => 'IPM', 'city' => 'Pune', 'active' => true]);
        $standard = Standard::query()->create([
            'code' => 'IS 302-2-80',
            'title' => 'Ceiling fans',
            'family' => 'Safety',
            'scheme' => 'BIS',
        ]);

        $this->actingAs($consultant)->post(route('labs.prices.store'), [
            'lab_id' => $lab->id,
            'standard_id' => $standard->id,
            'price' => 18000,
            'tat_days' => 10,
        ])->assertForbidden();

        $this->actingAs($coordinator)->post(route('labs.prices.store'), [
            'lab_id' => $lab->id,
            'standard_id' => $standard->id,
            'price' => 18000,
            'tat_days' => 10,
            'sample_note' => 'One finished fan',
        ])->assertRedirect();

        $offer = LabPrice::query()->first();
        $this->assertInstanceOf(LabPrice::class, $offer);
        $this->assertSame('18000.00', $offer->price);

        $payload = [
            'customer_id' => $customer->id,
            'standard_id' => $standard->id,
            'status' => 'intake',
            'sample_condition' => 'pending',
            'quoted_price' => 22000,
            'lab_cost' => 18000,
            'owner_id' => $coordinator->id,
        ];

        $this->actingAs($coordinator)->post(route('testing.store'), [
            ...$payload,
            'lab_id' => $other->id,
        ])->assertStatus(422);

        $this->actingAs($coordinator)->post(route('testing.store'), [
            ...$payload,
            'lab_id' => $lab->id,
        ])->assertRedirect();

        $this->assertSame(1, TestOrder::query()->count());

        Cache::flush();
        $first = PriceBook::offers();
        $second = PriceBook::offers();
        $this->assertSame($first, $second);
        $this->assertSame(18000.0, $second[0]['price']);
        $this->assertSame('Bay Test House', $second[0]['lab_name']);
        $this->assertSame('IS 302-2-80', $second[0]['standard_code']);
    }

    public function test_a_settled_invoice_is_not_chased_as_overdue(): void
    {
        $customer = Customer::query()->create([
            'code' => 'CUS-26-004',
            'legal_name' => 'Settled Goods',
            'brand_name' => 'Settled',
            'status' => 'active',
        ]);

        Invoice::query()->create([
            'number' => 'INV-2026-099',
            'customer_id' => $customer->id,
            'status' => 'issued',
            'issue_date' => now()->subMonths(2)->toDateString(),
            'due_date' => now()->subMonth()->toDateString(),
            'subtotal' => 100,
            'tax_amount' => 18,
            'total' => 118,
            'amount_paid' => 118,
        ]);

        $this->artisan('meridian:dispatch-reminders')->assertSuccessful();

        $this->assertSame(0, Reminder::query()->where('kind', 'collection')->count());
        $this->assertSame('paid', Invoice::query()->firstOrFail()->display_status);
    }

    public function test_the_scheduler_command_queues_a_due_follow_up(): void
    {
        $owner = User::factory()->create(['role' => 'consultant']);
        Lead::query()->create([
            'company' => 'Orchid Cables',
            'contact_name' => 'Dev Kapoor',
            'source' => 'inbound',
            'stage' => 'proposal',
            'estimated_value' => 90000,
            'owner_id' => $owner->id,
            'next_follow_up' => today(),
        ]);

        $this->artisan('meridian:dispatch-reminders')->assertSuccessful();

        $reminder = Reminder::query()->where('kind', 'follow_up')->first();
        $this->assertInstanceOf(Reminder::class, $reminder);
        $this->assertNotNull($reminder->dispatched_at);
        $this->assertSame($owner->id, $reminder->user_id);
    }

    public function test_the_instacertify_library_imports_once_and_the_website_can_post_a_lead(): void
    {
        $this->artisan('meridian:import-library')->assertSuccessful();
        $templates = QuotationTemplate::query()->count();
        $customers = Customer::query()->whereNotNull('external_id')->count();
        $leads = Lead::query()->whereNotNull('external_id')->count();

        $this->artisan('meridian:import-library')->assertSuccessful();

        $this->assertGreaterThan(40, $templates);
        $this->assertGreaterThan(50, $customers);
        $this->assertGreaterThan(100, $leads);
        $this->assertSame($templates, QuotationTemplate::query()->count());
        $this->assertSame($customers, Customer::query()->whereNotNull('external_id')->count());
        $this->assertSame($leads, Lead::query()->whereNotNull('external_id')->count());

        $director = User::factory()->create(['role' => 'director']);
        $this->actingAs($director)->get(route('library.index'))->assertOk();
        $this->actingAs($director)->get(route('calendar.index'))->assertOk();

        $template = QuotationTemplate::query()->where('name', 'BEE Star Label Consultancy')->first();
        $this->assertInstanceOf(QuotationTemplate::class, $template);
        $this->actingAs($director)
            ->get(route('quotations.create', ['template' => $template->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('template.name', 'BEE Star Label Consultancy')
                ->has('template.items'));

        config(['services.website_lead.token' => '']);

        $this->postJson('/api/website/leads', [
            'company' => 'Northwind Fans',
            'website_lead_id' => 'web-100',
        ])->assertStatus(503);

        config(['services.website_lead.token' => 'desk-token']);

        $this->postJson('/api/website/leads', [
            'company' => 'Northwind Fans',
            'name' => 'Asha Menon',
            'website_lead_id' => 'web-100',
            'project_type' => 'BIS',
            'estimated_value' => 48000,
        ])->assertUnauthorized();

        $this->postJson('/api/website/leads', [
            'company' => 'Northwind Fans',
            'name' => 'Asha Menon',
            'website_lead_id' => 'web-100',
            'project_type' => 'BIS',
            'estimated_value' => 48000,
        ], ['X-Meridian-Token' => 'desk-token'])->assertOk()->assertJsonPath('stage', 'new');

        $this->postJson('/api/website/leads', [
            'company' => 'Northwind Fans',
            'name' => 'Asha Menon',
            'website_lead_id' => 'web-100',
        ], ['X-Meridian-Token' => 'desk-token'])->assertOk();

        $this->assertSame(1, Lead::query()->where('website_lead_id', 'web-100')->count());
    }

    public function test_a_sample_and_a_document_request_can_be_logged(): void
    {
        $director = User::factory()->create(['role' => 'director']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-090',
            'legal_name' => 'Northwind Fans Private Limited',
            'brand_name' => 'Northwind',
            'status' => 'active',
            'city' => 'Gurugram',
        ]);

        $this->actingAs($director)->post(route('samples.store'), [
            'customer_id' => $customer->id,
            'description' => 'Two sealed adaptors',
            'status' => 'awaited',
            'condition' => 'pending',
            'quantity' => 2,
            'expected_on' => now()->addDays(3)->toDateString(),
        ])->assertRedirect();

        $this->assertDatabaseHas('samples', ['description' => 'Two sealed adaptors', 'status' => 'awaited']);
        $this->actingAs($director)->get(route('samples.index'))->assertOk();

        $this->actingAs($director)->post(route('documents.store'), [
            'customer_id' => $customer->id,
            'title' => 'BIS file',
            'items' => ['GST certificate', 'Brand authorisation'],
        ])->assertRedirect();

        $item = DocumentRequestItem::query()->first();
        $this->assertInstanceOf(DocumentRequestItem::class, $item);

        $this->actingAs($director)
            ->patch(route('documents.items.update', $item), ['received' => true])
            ->assertRedirect();

        $this->assertTrue($item->fresh()?->received);
        $this->actingAs($director)->get(route('documents.index'))->assertOk();
    }

    public function test_a_quotation_is_filed_on_the_customer_and_follows_the_profile(): void
    {
        $finance = User::factory()->create(['role' => 'finance']);
        $director = User::factory()->create(['role' => 'director']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-027',
            'legal_name' => 'Harbour Lighting Private Limited',
            'brand_name' => 'Harbour',
            'gstin' => '27AAAAA0000A1Z5',
            'state' => 'Maharashtra',
            'status' => 'active',
            'owner_id' => $director->id,
        ]);

        $this->actingAs($finance)->post(route('quotations.store'), [
            'customer_id' => $customer->id,
            'status' => 'draft',
            'issue_date' => '2026-12-01',
            'valid_until' => '2026-12-31',
            'subject' => 'Safety testing',
            'items' => [[
                'description' => 'IS 302 safety test',
                'qty' => 1,
                'unit_price' => 10000,
            ]],
        ])->assertRedirect();

        $quotation = Quotation::query()->firstOrFail();
        $this->assertSame('inter', $quotation->supply_kind);
        $this->assertSame(1, DriveNode::query()->where('customer_id', $customer->id)->where('name', $quotation->number.'.pdf')->count());

        $this->actingAs($director)->patch(route('customers.update', $customer), [
            'legal_name' => $customer->legal_name,
            'brand_name' => $customer->brand_name,
            'gstin' => '09AAAAA0000A1Z5',
            'state' => 'Uttar Pradesh',
            'status' => 'active',
            'owner_id' => $director->id,
        ])->assertRedirect();

        $quotation->refresh();
        $this->assertSame('intra', $quotation->supply_kind);
        $this->assertSame('900.00', $quotation->cgst_amount);
        $this->assertSame(1, DriveNode::query()->where('customer_id', $customer->id)->where('name', $quotation->number.'.pdf')->count());
    }

    public function test_an_issued_test_report_is_filed_on_the_customer(): void
    {
        $coordinator = User::factory()->create(['role' => 'lab_coordinator']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-028',
            'legal_name' => 'Sable Appliances Private Limited',
            'brand_name' => 'Sable',
            'status' => 'active',
        ]);
        $lab = Lab::query()->create(['name' => 'Bay Test House', 'code' => 'BTH', 'city' => 'Chennai', 'active' => true]);
        $standard = Standard::query()->create([
            'code' => 'IS 302-2-80',
            'title' => 'Ceiling fans',
            'family' => 'Safety',
            'scheme' => 'BIS',
        ]);
        LabPrice::query()->create([
            'lab_id' => $lab->id,
            'standard_id' => $standard->id,
            'price' => 18000,
            'tat_days' => 10,
        ]);

        $this->actingAs($coordinator)->post(route('testing.store'), [
            'customer_id' => $customer->id,
            'standard_id' => $standard->id,
            'lab_id' => $lab->id,
            'status' => 'testing',
            'sample_condition' => 'intact',
            'quoted_price' => 22000,
            'lab_cost' => 18000,
            'owner_id' => $coordinator->id,
            'due_on' => '2026-12-18',
        ])->assertRedirect();

        $order = TestOrder::query()->firstOrFail();

        $this->actingAs($coordinator)->patch(route('testing.update', $order), [
            'status' => 'issued',
            'sample_condition' => 'intact',
            'owner_id' => $coordinator->id,
            'report_on' => '2026-12-18',
            'due_on' => '2026-12-18',
        ])->assertRedirect();

        $this->assertDatabaseHas('drive_nodes', [
            'customer_id' => $customer->id,
            'name' => $order->code.'-report.pdf',
            'kind' => 'file',
        ]);

        $this->actingAs($coordinator)->get(route('calendar.index', ['month' => '2026-12']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('events', 1)
                ->where('events.0.kind', 'Testing')
                ->where('events.0.person_id', $coordinator->id));

        $this->actingAs($coordinator)->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('bench', 0));
    }

    public function test_a_delivered_project_opens_a_renewal_lead_a_month_ahead(): void
    {
        Carbon::setTestNow('2026-12-01');
        $director = User::factory()->create(['role' => 'director']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-029',
            'legal_name' => 'Lotus Fans Private Limited',
            'brand_name' => 'Lotus Fans',
            'status' => 'active',
            'city' => 'Indore',
        ]);
        $customer->contacts()->create([
            'name' => 'Imran Qureshi',
            'email' => 'imran@lotus.test',
            'is_primary' => true,
        ]);
        $project = Project::query()->create([
            'customer_id' => $customer->id,
            'code' => 'PRJ-26-014',
            'name' => 'BIS for ceiling fans',
            'status' => 'active',
            'owner_id' => $director->id,
        ]);

        $this->actingAs($director)->patch(route('projects.update', $project), [
            'status' => 'delivered',
            'priority' => 'medium',
            'health' => 'on_track',
            'owner_id' => $director->id,
            'requires_renewal' => true,
            'renewal_months' => 12,
            'renewal_on' => '2026-12-20',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $project->refresh();
        $this->assertTrue($project->requires_renewal);
        $this->assertSame('delivered', $project->status);
        $this->assertSame('2026-12-20', $project->renewal_on?->toDateString());

        $this->artisan('meridian:renewal-leads')->assertSuccessful();

        $lead = Lead::query()->where('source', 'renewal')->first();
        $this->assertInstanceOf(Lead::class, $lead);
        $this->assertSame($customer->id, $lead->customer_id);
        $this->assertSame('Imran Qureshi', $lead->contact_name);
        $this->assertSame('BIS for ceiling fans renewal', $lead->product_interest);

        $this->artisan('meridian:renewal-leads')->assertSuccessful();
        $this->assertSame(1, Lead::query()->where('source', 'renewal')->count());
        $this->assertSame('2027-12-20', $project->fresh()?->renewal_on?->toDateString());

        Project::query()->create([
            'customer_id' => $customer->id,
            'code' => 'PRJ-26-015',
            'name' => 'Later renewal',
            'status' => 'delivered',
            'requires_renewal' => true,
            'renewal_months' => 12,
            'renewal_on' => '2027-06-01',
            'delivered_on' => '2026-12-01',
            'owner_id' => $director->id,
        ]);

        $this->artisan('meridian:renewal-leads')->assertSuccessful();
        $this->assertSame(1, Lead::query()->where('source', 'renewal')->count());
        Carbon::setTestNow();
    }

    public function test_a_quotation_format_can_be_edited_and_the_import_leaves_it(): void
    {
        $this->artisan('meridian:import-library')->assertSuccessful();
        $finance = User::factory()->create(['role' => 'finance']);
        $consultant = User::factory()->create(['role' => 'consultant']);
        $template = QuotationTemplate::query()->where('name', 'BEE Star Label Consultancy')->first();
        $this->assertInstanceOf(QuotationTemplate::class, $template);

        $this->actingAs($consultant)->patch(route('library.update', $template), [
            'name' => 'Should not stick',
            'kind' => 'consulting',
            'active' => true,
            'sections' => [],
            'cost_lines' => [],
            'test_lines' => [],
        ])->assertForbidden();

        $this->actingAs($finance)->patch(route('library.update', $template), [
            'name' => 'BEE Star Label Consultancy',
            'kind' => 'consulting',
            'family' => 'BEE',
            'standard' => 'IS 17821',
            'validity_days' => 30,
            'active' => true,
            'sections' => [[
                'key' => 'payment_terms',
                'body' => 'Fifty percent with the order.',
            ]],
            'cost_lines' => [[
                'particulars' => 'Consultancy',
                'qty' => 1,
                'unit_price' => 45000,
                'destination' => 'Payable to Instacertify',
            ]],
            'test_lines' => [[
                'test_name' => 'Star rating',
                'standard' => 'IS 17821',
                'unit_price' => 8000,
                'samples' => 1,
            ]],
        ])->assertRedirect();

        $template->refresh();
        $this->assertTrue($template->customized);
        $this->assertSame('Consultancy', $template->cost_lines[0]['particulars'] ?? null);
        $this->assertEquals(45000, $template->cost_lines[0]['unit_price'] ?? null);
        $this->assertSame('Fifty percent with the order.', $template->sections['payment_terms'] ?? null);

        $this->artisan('meridian:import-library')->assertSuccessful();
        $template->refresh();
        $this->assertEquals(45000, $template->cost_lines[0]['unit_price'] ?? null);
        $this->assertSame('Fifty percent with the order.', $template->sections['payment_terms'] ?? null);

        $this->actingAs($finance)->post(route('library.store'))->assertRedirect();
        $created = QuotationTemplate::query()->whereNull('external_id')->first();
        $this->assertInstanceOf(QuotationTemplate::class, $created);
        $this->assertTrue($created->customized);
    }

    public function test_project_time_is_priced_for_the_director_only(): void
    {
        $director = User::factory()->create(['role' => 'director']);
        $consultant = User::factory()->create(['role' => 'consultant']);
        $finance = User::factory()->create(['role' => 'finance']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-041',
            'legal_name' => 'Sagar Pumps Private Limited',
            'brand_name' => 'Sagar Pumps',
            'status' => 'active',
            'city' => 'Lucknow',
            'state' => 'Uttar Pradesh',
        ]);
        $project = Project::query()->create([
            'customer_id' => $customer->id,
            'code' => 'PRJ-26-041',
            'name' => 'BIS for pumps',
            'status' => 'active',
            'owner_id' => $consultant->id,
        ]);

        $this->actingAs($consultant)->post(route('work-categories.store'), [
            'name' => 'Pump testing',
            'hourly_rate' => 97531.25,
        ])->assertForbidden();

        $this->actingAs($director)->post(route('work-categories.store'), [
            'name' => 'Pump testing',
            'hourly_rate' => 97531.25,
        ])->assertRedirect();

        $category = WorkCategory::query()->where('name', 'Pump testing')->firstOrFail();
        $this->assertSame('97531.25', $category->hourly_rate);

        $this->actingAs($consultant)->patch(route('work-categories.update', $category), [
            'hourly_rate' => 1,
        ])->assertForbidden();
        $this->assertSame('97531.25', $category->refresh()->hourly_rate);

        $this->actingAs($consultant)->patch(route('projects.update', $project), [
            'status' => 'active',
            'priority' => 'medium',
            'health' => 'on_track',
            'owner_id' => $consultant->id,
            'work_category_id' => $category->id,
        ])->assertRedirect()->assertSessionHasNoErrors();

        $this->actingAs($consultant)->post(route('projects.time.store', $project), [
            'hours' => 2,
            'note' => 'Sample dispatch follow-up',
        ])->assertRedirect();

        $hidden = $this->actingAs($consultant)->get(route('projects.show', $project));
        $hidden->assertOk();
        $hidden->assertInertia(fn (Assert $page) => $page
            ->where('director', false)
            ->where('time.hours', 2)
            ->where('time.rate', null)
            ->where('time.value', null)
            ->where('time.entries.0.note', 'Sample dispatch follow-up')
            ->missing('categories.0.hourly_rate'));
        $this->assertStringNotContainsString('97531', $hidden->getContent() ?: '');
        $this->assertStringNotContainsString('hourly_rate', $hidden->getContent() ?: '');

        $shown = $this->actingAs($director)->get(route('projects.show', $project));
        $shown->assertOk();
        $shown->assertInertia(fn (Assert $page) => $page
            ->where('director', true)
            ->where('time.hours', 2)
            ->where('time.rate', (float) '97531.25')
            ->where('time.value', round(2 * (float) '97531.25', 2)));

        $board = $this->actingAs($consultant)->get(route('projects.index'));
        $board->assertOk();
        $this->assertStringNotContainsString('97531', $board->getContent() ?: '');
        $this->assertStringNotContainsString('hourly_rate', $board->getContent() ?: '');

        $this->actingAs($finance)->post(route('quotations.store'), [
            'customer_id' => $customer->id,
            'project_id' => $project->id,
            'work_category_id' => $category->id,
            'status' => 'draft',
            'issue_date' => '2026-12-01',
            'valid_until' => '2026-12-31',
            'subject' => 'Pump testing quotation',
            'items' => [[
                'description' => 'IS 8034 pump test',
                'qty' => 1,
                'unit_price' => 15000,
                'tat_days' => 10,
            ]],
        ])->assertRedirect();

        $quotation = Quotation::query()->where('subject', 'Pump testing quotation')->firstOrFail();
        $this->assertSame($category->id, $quotation->work_category_id);

        $quotePage = $this->actingAs($finance)->get(route('quotations.create'));
        $quotePage->assertOk();
        $quotePage->assertInertia(fn (Assert $page) => $page
            ->where('director', false)
            ->where('categories.0.name', 'Pump testing')
            ->missing('categories.0.hourly_rate'));
        $this->assertStringNotContainsString('97531', $quotePage->getContent() ?: '');
    }

    public function test_each_certification_keeps_its_own_document_list_on_the_customer(): void
    {
        $director = User::factory()->create(['role' => 'director']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-077',
            'legal_name' => 'Harbor Appliances Private Limited',
            'brand_name' => 'Harbor',
            'status' => 'active',
            'city' => 'Pune',
        ]);
        $other = Customer::query()->create([
            'code' => 'CUS-26-078',
            'legal_name' => 'Other Mills Private Limited',
            'brand_name' => 'Other Mills',
            'status' => 'active',
            'city' => 'Pune',
        ]);

        $this->actingAs($director)->post(route('certifications.store'), [
            'customer_id' => $customer->id,
            'scheme' => 'BIS',
            'subtype' => 'CRS',
            'product' => 'Adapter',
            'stage' => 'documents',
            'owner_id' => $director->id,
        ])->assertRedirect();

        $this->actingAs($director)->post(route('certifications.store'), [
            'customer_id' => $customer->id,
            'scheme' => 'BIS',
            'subtype' => 'ISI',
            'product' => 'Mixer',
            'stage' => 'documents',
            'owner_id' => $director->id,
        ])->assertRedirect();

        $crs = Certification::query()->where('subtype', 'CRS')->firstOrFail();
        $isi = Certification::query()->where('subtype', 'ISI')->firstOrFail();
        $crsRequest = DocumentRequest::query()->where('certification_id', $crs->id)->firstOrFail();
        $isiRequest = DocumentRequest::query()->where('certification_id', $isi->id)->firstOrFail();

        $this->assertSame($customer->id, $crsRequest->customer_id);
        $this->assertSame($customer->id, $isiRequest->customer_id);
        $this->assertTrue($crsRequest->items()->where('name', 'Test report from a BIS-recognised laboratory')->exists());
        $this->assertFalse($crsRequest->items()->where('name', 'Factory layout plan')->exists());
        $this->assertTrue($isiRequest->items()->where('name', 'Factory layout plan')->exists());
        $this->assertFalse($isiRequest->items()->where('name', 'Test report from a BIS-recognised laboratory')->exists());

        $item = $crsRequest->items()->firstOrFail();
        $this->actingAs($director)->patch(route('documents.items.update', $item), ['received' => true])->assertRedirect();
        $this->assertTrue($item->fresh()?->received);
        $this->assertSame(0, $isiRequest->items()->where('received', true)->count());

        $this->actingAs($director)->get(route('certifications.show', $crs))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('certification.document_request.customer_id', $customer->id)
                ->has('certification.document_request.items', 9)
                ->where('certification.document_request.items.8.name', 'Test report from a BIS-recognised laboratory'));

        $this->actingAs($director)->get(route('customers.show', $customer))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('customer.document_requests', 2)
                ->where('customer.document_requests.0.customer_id', $customer->id));

        $this->actingAs($director)->post(route('documents.store'), [
            'customer_id' => $other->id,
            'certification_id' => $crs->id,
            'title' => 'Wrong customer',
            'items' => ['GST certificate'],
        ])->assertSessionHasErrors('certification_id');

        $this->actingAs($director)->post(route('documents.store'), [
            'customer_id' => $customer->id,
            'certification_id' => $crs->id,
            'title' => 'Second list',
            'items' => ['GST certificate'],
        ])->assertRedirect();

        $this->assertSame(1, DocumentRequest::query()->where('certification_id', $crs->id)->count());
    }

    public function test_a_shared_quotation_stays_editable_until_the_customer_decides(): void
    {
        $finance = User::factory()->create(['role' => 'finance']);
        $consultant = User::factory()->create(['role' => 'consultant']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-220',
            'legal_name' => 'Northwind Appliances Private Limited',
            'brand_name' => 'Northwind',
            'status' => 'active',
            'city' => 'Noida',
        ]);
        $payload = [
            'customer_id' => $customer->id,
            'status' => 'draft',
            'issue_date' => '2026-12-01',
            'valid_until' => '2026-12-31',
            'subject' => 'Mixer grinder BIS CRS',
            'items' => [[
                'description' => 'BIS CRS coordination',
                'qty' => 1,
                'unit_price' => 97531.25,
                'tat_days' => 10,
            ]],
        ];

        $this->actingAs($finance)->post(route('quotations.store'), $payload)->assertRedirect();
        $quotation = Quotation::query()->firstOrFail();

        $this->actingAs($consultant)->get(route('quotations.index'))->assertOk();
        $this->actingAs($consultant)->post(route('quotations.share', $quotation))->assertForbidden();

        $this->actingAs($finance)->post(route('quotations.share', $quotation))->assertRedirect();
        $quotation->refresh();
        $this->assertSame('sent', $quotation->status);
        $this->assertNotNull($quotation->share_token);
        $this->assertNotNull($quotation->shared_at);

        $this->actingAs($finance)->get(route('quotations.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('quotations.0.editable', true)
                ->where('quotations.0.status', 'sent'));

        $this->get(route('quotations.public', $quotation->share_token))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('quotations/public')
                ->where('quotation.number', $quotation->number)
                ->where('quotation.status', 'sent'));

        $this->get(route('quotations.public.pdf', $quotation->share_token))->assertOk();
        $this->assertStringStartsWith('%PDF', (string) $this->get(route('quotations.public.pdf', $quotation->share_token))->getContent());

        $this->post(route('quotations.decide', $quotation->share_token), [
            'decision' => 'accepted',
            'note' => 'Please proceed',
        ])->assertRedirect();
        $quotation->refresh();
        $this->assertSame('accepted', $quotation->status);
        $this->assertSame('Please proceed', $quotation->decision_note);

        $this->post(route('quotations.decide', $quotation->share_token), [
            'decision' => 'declined',
            'note' => 'Changed our mind',
        ])->assertRedirect();
        $quotation->refresh();
        $this->assertSame('accepted', $quotation->status);
        $this->assertSame('Please proceed', $quotation->decision_note);

        $this->actingAs($finance)->put(route('quotations.update', $quotation), [
            ...$payload,
            'subject' => 'Changed after acceptance',
        ])->assertSessionHasErrors('status');
        $quotation->refresh();
        $this->assertSame('Mixer grinder BIS CRS', $quotation->subject);

        $this->actingAs($finance)->post(route('quotations.store'), [
            ...$payload,
            'subject' => 'Second quotation',
        ])->assertRedirect();
        $second = Quotation::query()->where('subject', 'Second quotation')->firstOrFail();
        $this->actingAs($finance)->post(route('quotations.share', $second))->assertRedirect();
        $second->refresh();
        $this->actingAs($finance)->put(route('quotations.update', $second), [
            ...$payload,
            'status' => 'sent',
            'subject' => 'Second quotation, revised',
        ])->assertRedirect();
        $second->refresh();
        $this->assertSame('Second quotation, revised', $second->subject);

        $this->post(route('quotations.decide', $second->share_token), [
            'decision' => 'declined',
            'note' => 'Scope is too wide',
        ])->assertRedirect();
        $second->refresh();
        $this->assertSame('declined', $second->status);
        $this->assertSame('Scope is too wide', $second->decision_note);

        $this->get(route('quotations.public', 'not-a-real-token'))->assertNotFound();
    }

    public function test_a_customer_can_accept_or_ask_to_revise_a_shared_quotation(): void
    {
        $finance = User::factory()->create(['role' => 'finance']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-441',
            'legal_name' => 'Revise Appliances Private Limited',
            'brand_name' => 'Revise',
            'status' => 'active',
            'state' => 'Uttar Pradesh',
            'gstin' => '09ABCDE1234F1Z5',
        ]);
        $payload = [
            'customer_id' => $customer->id,
            'status' => 'draft',
            'issue_date' => '2026-12-08',
            'valid_until' => '2027-01-08',
            'subject' => 'First offer',
            'items' => [[
                'description' => 'Coordination',
                'qty' => 1,
                'unit_price' => 4000,
            ]],
        ];

        $this->actingAs($finance)->post(route('quotations.store'), $payload)->assertRedirect();
        $quotation = Quotation::query()->where('subject', 'First offer')->firstOrFail();
        $this->actingAs($finance)->post(route('quotations.share', $quotation))->assertRedirect();
        $quotation->refresh();

        $this->post(route('quotations.decide', $quotation->share_token), [
            'decision' => 'revision',
        ])->assertSessionHasErrors('note');

        $this->post(route('quotations.decide', $quotation->share_token), [
            'decision' => 'revision',
            'note' => 'Please reduce the consultancy fee',
        ])->assertRedirect();
        $quotation->refresh();
        $this->assertSame('revision', $quotation->status);
        $this->assertSame('Please reduce the consultancy fee', $quotation->decision_note);

        $this->actingAs($finance)->put(route('quotations.update', $quotation), [
            ...$payload,
            'status' => 'revision',
            'subject' => 'Revised offer',
        ])->assertRedirect();
        $quotation->refresh();
        $this->assertSame('Revised offer', $quotation->subject);

        $this->actingAs($finance)->post(route('quotations.share', $quotation))->assertRedirect();
        $quotation->refresh();
        $this->assertSame('sent', $quotation->status);

        $this->post(route('quotations.decide', $quotation->share_token), [
            'decision' => 'accepted',
        ])->assertRedirect();
        $quotation->refresh();
        $this->assertSame('accepted', $quotation->status);
    }

    public function test_global_search_respects_module_permissions_and_finds_records(): void
    {
        $director = User::factory()->create(['role' => 'director']);
        $finance = User::factory()->create(['role' => 'finance']);

        $customer = Customer::create([
            'code' => 'CUS-26-301',
            'brand_name' => 'ZohoVolt Devices',
            'legal_name' => 'ZohoVolt Devices Pvt Ltd',
            'status' => 'active',
            'owner_id' => $director->id,
        ]);

        Lead::create([
            'company' => 'ZohoVolt Labs Lead',
            'contact_name' => 'Ananya',
            'source' => 'website',
            'stage' => 'qualified',
            'owner_id' => $director->id,
        ]);

        $directorResults = $this->actingAs($director)
            ->getJson(route('search', ['q' => 'ZohoVolt']))
            ->assertOk()
            ->json('results');

        $kinds = collect($directorResults)->pluck('kind')->all();
        $this->assertContains('Customer', $kinds);
        $this->assertContains('Lead', $kinds);

        $financeResults = $this->actingAs($finance)
            ->getJson(route('search', ['q' => 'ZohoVolt']))
            ->assertOk()
            ->json('results');

        $financeKinds = collect($financeResults)->pluck('kind')->all();
        $this->assertContains('Customer', $financeKinds);
        $this->assertNotContains('Lead', $financeKinds);
        $this->assertSame($customer->brand_name, $financeResults[0]['title']);
    }

    public function test_lead_to_quotation_to_project_knitted_workflow_and_inline_status(): void
    {
        $director = User::factory()->create(['role' => 'director']);

        $template = QuotationTemplate::create([
            'name' => 'BIS CRS Adapter Format',
            'kind' => 'consulting',
            'service_name' => 'BIS CRS Registration',
            'certification_type' => 'BIS CRS',
            'timeline' => '35-45 Working Days',
            'validity_days' => 30,
            'sections' => ['scope' => '<p>End-to-end BIS CRS registration.</p>'],
            'cost_lines' => [[
                'title' => 'Consultancy Fee',
                'amount' => 45000,
                'destination' => 'Payable to Instacertify',
            ]],
            'test_lines' => [[
                'title' => 'IS 13252 Safety Test',
                'amount' => 32000,
            ]],
            'active' => true,
        ]);

        $lead = Lead::create([
            'company' => 'Apex Power India',
            'contact_name' => 'Ritesh Sharma',
            'email' => 'ritesh@apexpower.test',
            'phone' => '+91 98100 11111',
            'source' => 'website',
            'stage' => 'qualified',
            'owner_id' => $director->id,
        ]);

        $response = $this->actingAs($director)->post(route('leads.quote', $lead));
        $lead->refresh();
        $this->assertNotNull($lead->customer_id);
        $this->assertSame('quoted', $lead->stage);
        $response->assertRedirect(route('quotations.create', [
            'customer' => $lead->customer_id,
            'lead' => $lead->id,
        ]));

        $this->actingAs($director)
            ->get(route('quotations.create', ['customer' => $lead->customer_id, 'lead' => $lead->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('finance/quote')
                ->where('defaults.customer_id', $lead->customer_id)
                ->where('defaults.lead_id', $lead->id)
                ->where('templates.0.service_name', 'BIS CRS Registration'));

        $this->actingAs($director)->post(route('quotations.store'), [
            'customer_id' => $lead->customer_id,
            'lead_id' => $lead->id,
            'quotation_template_id' => $template->id,
            'status' => 'draft',
            'issue_date' => '2026-12-02',
            'valid_until' => '2027-01-01',
            'subject' => 'BIS CRS Registration for Power Adapter',
            'service_name' => 'BIS CRS Registration',
            'certification_type' => 'BIS CRS',
            'timeline' => '35-45 Working Days',
            'sections' => [
                'scope' => 'End-to-end BIS CRS registration.',
            ],
            'items' => [
                [
                    'description' => 'Consultancy Fee',
                    'destination' => 'Payable to Instacertify',
                    'category' => 'cost',
                    'qty' => 1,
                    'unit_price' => 45000,
                    'tat_days' => 15,
                ],
                [
                    'description' => 'IS 13252 Safety Test',
                    'destination' => 'Payable to Laboratory',
                    'category' => 'test',
                    'qty' => 1,
                    'unit_price' => 32000,
                    'tat_days' => 20,
                ],
            ],
        ])->assertRedirect();

        $quotation = Quotation::query()->where('lead_id', $lead->id)->firstOrFail();
        $this->assertSame($template->id, $quotation->quotation_template_id);
        $this->assertSame('BIS CRS', $quotation->certification_type);
        $this->assertSame('35-45 Working Days', $quotation->timeline);
        $this->assertCount(1, $quotation->sections ?? []);
        $this->assertSame('Payable to Laboratory', $quotation->items()->where('category', 'test')->value('destination'));

        $this->actingAs($director)
            ->patch(route('quotations.status', $quotation), ['status' => 'sent'])
            ->assertRedirect();
        $quotation->refresh();
        $this->assertSame('sent', $quotation->status);

        $this->actingAs($director)
            ->post(route('quotations.project', $quotation))
            ->assertRedirect();
        $quotation->refresh();
        $this->assertNotNull($quotation->project_id);
        $project = Project::query()->findOrFail($quotation->project_id);
        $this->assertSame($lead->customer_id, $project->customer_id);
        $this->assertSame(2, $project->tasks()->count());

        $this->actingAs($director)->post(route('quotations.share', $quotation))->assertRedirect();
        $quotation->refresh();
        $this->post(route('quotations.decide', $quotation->share_token), [
            'decision' => 'accepted',
        ])->assertRedirect();

        $this->actingAs($director)
            ->patch(route('quotations.status', $quotation), ['status' => 'draft'])
            ->assertSessionHasErrors('status');
    }

    public function test_sample_movement_and_customer_document_are_recorded_on_the_account(): void
    {
        $director = User::factory()->create(['role' => 'director']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-410',
            'legal_name' => 'Ledger Labs Private Limited',
            'brand_name' => 'Ledger Labs',
            'status' => 'active',
            'owner_id' => $director->id,
        ]);

        $this->actingAs($director)->post(route('leads.store'), [
            'company' => 'Ledger Labs',
            'contact_name' => 'Meera',
            'email' => 'meera@ledger.test',
            'phone' => '9810012345',
            'source' => 'website',
            'stage' => 'contacted',
            'estimated_value' => 25000,
            'owner_id' => $director->id,
            'request_category' => 'Certification',
            'project_type' => 'BIS CRS',
            'whatsapp' => '9810012345',
        ])->assertRedirect();

        $lead = Lead::query()->where('company', 'Ledger Labs')->firstOrFail();
        $this->assertSame('contacted', $lead->stage);
        $this->assertSame('BIS CRS', $lead->project_type);
        $this->assertSame('Certification', $lead->request_category);

        $this->actingAs($director)->post(route('samples.store'), [
            'customer_id' => $customer->id,
            'description' => 'Two sealed adaptors',
            'status' => 'awaited',
            'condition' => 'pending',
            'quantity' => 2,
        ])->assertRedirect();

        $sample = Sample::query()->firstOrFail();
        $this->assertSame(1, $sample->movements()->count());

        $this->actingAs($director)->patch(route('samples.update', $sample), [
            'status' => 'at_lab',
            'condition' => 'pending',
            'location' => 'Partner laboratory',
        ])->assertRedirect();

        $sample->refresh();
        $this->assertSame('at_lab', $sample->status);
        $this->assertSame(2, SampleMovement::query()->where('sample_id', $sample->id)->count());
        $this->assertTrue(
            Activity::query()->where('customer_id', $customer->id)->where('body', 'like', '%is now%')->exists(),
        );

        $this->actingAs($director)->post(route('documents.store'), [
            'customer_id' => $customer->id,
            'title' => 'BIS CRS papers',
            'items' => ['GST certificate', 'Product photos'],
        ])->assertRedirect();

        $item = DocumentRequestItem::query()->where('name', 'GST certificate')->firstOrFail();
        $this->actingAs($director)->patch(route('documents.items.update', $item), [
            'received' => true,
        ])->assertRedirect();

        $item->refresh();
        $this->assertTrue($item->received);
        $this->assertTrue(
            Activity::query()->where('customer_id', $customer->id)->where('body', 'like', '%GST certificate%')->exists(),
        );

        $this->actingAs($director)->get(route('customers.show', $customer))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('customers/show')
                ->has('customer.samples', 1)
                ->has('customer.document_requests.0.items', 2));
    }

    public function test_a_test_request_prints_a_trf_barcode_and_collects_product_details(): void
    {
        $coordinator = User::factory()->create(['role' => 'lab_coordinator']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-430',
            'legal_name' => 'Trace Labs Private Limited',
            'brand_name' => 'Trace Labs',
            'status' => 'active',
        ]);
        $lab = Lab::query()->create(['name' => 'North Lab', 'code' => 'NLB', 'city' => 'Noida', 'active' => true]);
        $standard = Standard::query()->create([
            'code' => 'IS 13252',
            'title' => 'IT equipment',
            'family' => 'Safety',
            'scheme' => 'BIS',
        ]);
        LabPrice::query()->create([
            'lab_id' => $lab->id,
            'standard_id' => $standard->id,
            'price' => 12000,
            'tat_days' => 12,
        ]);

        $this->actingAs($coordinator)->post(route('testing.store'), [
            'customer_id' => $customer->id,
            'standard_id' => $standard->id,
            'lab_id' => $lab->id,
            'status' => 'intake',
            'sample_condition' => 'pending',
            'quoted_price' => 15000,
            'lab_cost' => 12000,
            'owner_id' => $coordinator->id,
            'print_labels' => true,
        ])->assertRedirect();

        $order = TestOrder::query()->where('customer_id', $customer->id)->firstOrFail();
        $sample = Sample::query()->where('test_order_id', $order->id)->firstOrFail();
        $this->assertSame($order->code, $sample->trf_number);

        $this->actingAs($coordinator)->get(route('testing.labels', $order))
            ->assertOk()
            ->assertSee($order->code)
            ->assertSee($sample->code)
            ->assertSee('Instacertify', false)
            ->assertSee('/scan/'.$sample->code, false)
            ->assertSee('<svg', false)
            ->assertSee('TRF', false);

        $this->actingAs($coordinator)->post(route('testing.share', $order))->assertRedirect();
        $order->refresh();
        $this->assertNotNull($order->share_token);

        $this->post(route('testing.product', $order->share_token), [
            'product_name' => '65 W adapter',
            'model' => 'AD-65',
            'brand' => 'Trace',
        ])->assertRedirect();

        $order->refresh();
        $this->assertSame('65 W adapter', $order->product['product_name'] ?? null);
        $this->assertNotNull($order->product_received_at);
        $this->assertTrue(
            Activity::query()->where('customer_id', $customer->id)->where('body', 'like', '%65 W adapter%')->exists(),
        );
    }

    public function test_a_quotation_becomes_a_proforma_and_a_zoho_estimate(): void
    {
        config([
            'services.zoho_books.organization_id' => 'org-1',
            'services.zoho_books.client_id' => 'client',
            'services.zoho_books.client_secret' => 'secret',
            'services.zoho_books.refresh_token' => 'refresh',
            'services.zoho_books.dc' => 'in',
        ]);

        Http::fake(function ($request) {
            $url = $request->url();

            if (str_contains($url, 'oauth/v2/token')) {
                return Http::response(['access_token' => 'token-1']);
            }

            if (str_contains($url, '/contacts') && $request->method() === 'GET') {
                return Http::response(['contacts' => []]);
            }

            if (str_contains($url, '/contacts')) {
                return Http::response(['contact' => ['contact_id' => 'contact-9']]);
            }

            if (str_contains($url, '/estimates')) {
                return Http::response(['estimate' => ['estimate_id' => 'est-1', 'estimate_number' => 'EST-1']]);
            }

            if (str_contains($url, '/invoices')) {
                return Http::response(['invoice' => ['invoice_id' => 'inv-1', 'invoice_number' => 'PI-ZOHO-1']]);
            }

            return Http::response(['message' => 'Unexpected '.$url], 500);
        });

        $finance = User::factory()->create(['role' => 'finance']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-431',
            'legal_name' => 'Books Customer Private Limited',
            'brand_name' => 'Books Customer',
            'status' => 'active',
            'gstin' => '09ABCDE1234F1Z5',
            'state' => 'Uttar Pradesh',
        ]);

        $this->actingAs($finance)->post(route('quotations.store'), [
            'customer_id' => $customer->id,
            'status' => 'draft',
            'issue_date' => '2026-12-08',
            'valid_until' => '2027-01-08',
            'subject' => 'BIS CRS for the adapter',
            'items' => [[
                'description' => 'Consultancy',
                'qty' => 1,
                'unit_price' => 10000,
            ]],
        ])->assertRedirect();

        $quotation = Quotation::query()->where('customer_id', $customer->id)->firstOrFail();

        $this->actingAs($finance)->post(route('quotations.zoho', $quotation))->assertRedirect();
        $quotation->refresh();
        $this->assertSame('est-1', $quotation->zoho_estimate_id);
        $this->assertSame('contact-9', $customer->fresh()?->zoho_contact_id);

        $journals = JournalLine::query()->count();
        $this->actingAs($finance)->post(route('quotations.proforma', $quotation))->assertRedirect();
        $proforma = Invoice::query()->where('quotation_id', $quotation->id)->where('kind', 'proforma')->firstOrFail();
        $this->assertSame('PI-ZOHO-1', $proforma->zoho_invoice_number);
        $this->assertSame($journals, JournalLine::query()->count());

        $this->get(route('invoices.pdf', $proforma))->assertOk();
    }

    public function test_customer_quotation_hides_the_preparer_and_roles_stay_in_step(): void
    {
        $director = User::factory()->create(['role' => 'director', 'name' => 'Nikhil Tiwari']);
        $manager = User::factory()->create(['role' => 'operations_manager', 'name' => 'Ops Manager']);
        $executive = User::factory()->create([
            'role' => 'operations_executive',
            'name' => 'Ops Executive',
            'manager_id' => $manager->id,
        ]);
        $seo = User::factory()->create(['role' => 'seo', 'name' => 'Seo Writer']);
        $hr = User::factory()->create(['role' => 'hr', 'name' => 'People Lead']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-440',
            'legal_name' => 'Quiet Quote Private Limited',
            'brand_name' => 'Quiet Quote',
            'status' => 'active',
            'state' => 'Uttar Pradesh',
            'gstin' => '09ABCDE1234F1Z5',
        ]);

        $this->actingAs($director)->post(route('quotations.store'), [
            'customer_id' => $customer->id,
            'status' => 'draft',
            'issue_date' => '2026-12-08',
            'valid_until' => '2027-01-08',
            'subject' => 'Adapter quotation',
            'items' => [[
                'description' => 'Coordination',
                'qty' => 1,
                'unit_price' => 5000,
            ]],
        ])->assertRedirect();

        $quotation = Quotation::query()->where('customer_id', $customer->id)->firstOrFail();
        $quotation->update(['owner_id' => $director->id]);
        $pdf = $this->actingAs($director)->get(route('quotations.pdf', $quotation));
        $pdf->assertOk();
        $this->assertStringNotContainsString('Prepared by', (string) $pdf->getContent());

        $this->actingAs($seo)->post(route('seo.store'), [
            'kind' => 'post',
            'title' => 'BIS CRS landing page',
            'channel' => 'Blog',
            'status' => 'done',
            'worked_on' => now()->toDateString(),
        ])->assertRedirect();

        $this->actingAs($hr)->get(route('seo.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('seo/index')
                ->where('entries.0.title', 'BIS CRS landing page'));

        $this->actingAs($seo)->get(route('operations.index'))->assertForbidden();
        $this->actingAs($executive)->get(route('leads.index'))->assertForbidden();

        Lead::query()->create([
            'company' => 'Mapped Sale',
            'contact_name' => 'Asha',
            'source' => 'website',
            'stage' => 'new',
            'owner_id' => $executive->id,
        ]);

        $this->actingAs($manager)->get(route('operations.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('operations/index')
                ->where('scope', 'team')
                ->where('leads.0.company', 'Mapped Sale'));

        $this->actingAs($director)->patch(route('team.update', $executive), [
            'role' => 'operations_executive',
            'manager_id' => $manager->id,
            'title' => 'Desk executive',
        ])->assertRedirect();

        $this->assertSame('Desk executive', $executive->fresh()?->title);
        $this->assertSame(1, SeoEntry::query()->count());
    }

    public function test_only_an_admin_can_create_a_person_and_choose_their_access(): void
    {
        $director = User::factory()->create(['role' => 'director']);
        $consultant = User::factory()->create(['role' => 'consultant']);

        $this->actingAs($consultant)->get(route('people.index'))->assertForbidden();
        $this->actingAs($consultant)->post(route('people.store'), [])->assertForbidden();

        $permissions = User::preset('consultant');
        $permissions['leads'] = 'read';
        $permissions['finance'] = 'none';

        $this->actingAs($director)->post(route('people.store'), [
            'name' => 'New Consultant',
            'email' => 'new.consultant@meridian.test',
            'password' => 'password1',
            'password_confirmation' => 'password1',
            'role' => 'consultant',
            'permissions' => $permissions,
        ])->assertRedirect();

        $created = User::query()->where('email', 'new.consultant@meridian.test')->firstOrFail();
        $this->assertTrue($created->canModule('leads'));
        $this->assertFalse($created->canModule('leads', true));
        $this->assertFalse($created->canModule('finance'));

        $this->actingAs($created)->get(route('leads.index'))->assertOk();
        $this->actingAs($created)->get(route('finance.index'))->assertForbidden();
        $this->actingAs($director)->patch(route('people.update', $director), [
            'name' => $director->name,
            'email' => $director->email,
            'role' => 'director',
            'permissions' => User::preset('director'),
        ])->assertForbidden();

        $this->assertTrue(auth()->attempt([
            'email' => 'new.consultant@meridian.test',
            'password' => 'password1',
        ]));
        auth()->logout();

        $this->actingAs($created)->delete(route('people.destroy', $created))->assertForbidden();
        $this->actingAs($director)->delete(route('people.destroy', $director))->assertForbidden();
        $this->actingAs($director)->delete(route('people.destroy', $created))->assertRedirect();
        $this->assertNull(User::query()->find($created->id));

        $this->actingAs($director)->get(route('admin.people'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('admin/people'));
        $this->actingAs($consultant)->get(route('admin.people'))->assertForbidden();
    }

    public function test_a_quote_uses_the_weekly_exchange_rate_for_a_foreign_currency(): void
    {
        $director = User::factory()->create(['role' => 'director']);
        $finance = User::factory()->create(['role' => 'finance']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-442',
            'legal_name' => 'Dollar Customer Private Limited',
            'brand_name' => 'Dollar Customer',
            'status' => 'active',
            'state' => 'Maharashtra',
            'gstin' => '27ABCDE1234F1Z5',
        ]);
        $payload = [
            'customer_id' => $customer->id,
            'status' => 'draft',
            'currency' => 'USD',
            'issue_date' => '2026-12-08',
            'valid_until' => '2027-01-08',
            'subject' => 'Dollar quotation',
            'items' => [[
                'description' => 'Coordination',
                'qty' => 1,
                'unit_price' => 100,
            ]],
        ];

        $this->actingAs($finance)->post(route('quotations.store'), $payload)->assertSessionHasErrors('currency');
        $this->actingAs($finance)->post(route('exchange.store'), [
            'rates' => ['USD' => 84.5],
        ])->assertForbidden();

        $this->actingAs($director)->post(route('exchange.store'), [
            'rates' => ['USD' => 84.5, 'EUR' => 92],
        ])->assertRedirect();

        $this->actingAs($finance)->post(route('quotations.store'), $payload)->assertRedirect();
        $quotation = Quotation::query()->where('subject', 'Dollar quotation')->firstOrFail();
        $this->assertSame('USD', $quotation->currency);
        $this->assertSame('84.5000', $quotation->exchange_rate);
        $this->assertSame('100.00', $quotation->subtotal);

        config([
            'services.zoho_books.organization_id' => 'org-1',
            'services.zoho_books.client_id' => 'client',
            'services.zoho_books.client_secret' => 'secret',
            'services.zoho_books.refresh_token' => 'refresh',
            'services.zoho_books.dc' => 'in',
        ]);
        Http::fake(function ($request) {
            $url = $request->url();

            if (str_contains($url, 'oauth')) {
                return Http::response(['access_token' => 'token-1']);
            }

            if (str_contains($url, '/contacts') && $request->method() === 'GET') {
                return Http::response(['contacts' => []]);
            }

            if (str_contains($url, '/contacts')) {
                return Http::response(['contact' => ['contact_id' => 'contact-dollar']]);
            }

            if (str_contains($url, '/invoices/')) {
                return Http::response(['invoice' => ['invoice_id' => 'inv-dollar', 'invoice_number' => 'INV-DOLLAR']]);
            }

            if (str_contains($url, '/invoices')) {
                return Http::response(['invoice' => ['invoice_id' => 'inv-dollar', 'invoice_number' => 'INV-DOLLAR']]);
            }

            return Http::response(['message' => 'Unexpected '.$url], 500);
        });

        $this->actingAs($finance)->post(route('quotations.invoice', $quotation))->assertRedirect();
        $invoice = Invoice::query()->where('quotation_id', $quotation->id)->firstOrFail();
        $this->assertSame('8450.00', $invoice->subtotal);
        $this->assertSame('inv-dollar', $invoice->zoho_invoice_id);
    }

    public function test_zoho_books_sync_brings_an_invoice_onto_the_customer(): void
    {
        config([
            'services.zoho_books.organization_id' => 'org-1',
            'services.zoho_books.client_id' => 'client',
            'services.zoho_books.client_secret' => 'secret',
            'services.zoho_books.refresh_token' => 'refresh',
            'services.zoho_books.dc' => 'in',
        ]);
        Http::fake(function ($request) {
            $url = $request->url();

            if (str_contains($url, 'oauth')) {
                return Http::response(['access_token' => 'token-1']);
            }

            if (str_contains($url, '/invoices')) {
                return Http::response([
                    'invoices' => [[
                        'invoice_id' => 'inv-sync',
                        'invoice_number' => 'INV-SYNC',
                        'customer_id' => 'contact-sync',
                        'date' => '2026-12-08',
                        'total' => 5000,
                        'balance' => 5000,
                        'status' => 'sent',
                        'sub_total' => 4237.29,
                        'tax_total' => 762.71,
                    ]],
                    'page_context' => ['has_more_page' => false],
                ]);
            }

            if (str_contains($url, '/customerpayments')) {
                return Http::response([
                    'customerpayments' => [],
                    'page_context' => ['has_more_page' => false],
                ]);
            }

            return Http::response(['message' => 'Unexpected '.$url], 500);
        });

        $finance = User::factory()->create(['role' => 'finance']);
        Customer::query()->create([
            'code' => 'CUS-26-443',
            'legal_name' => 'Synced Books Private Limited',
            'brand_name' => 'Synced Books',
            'status' => 'active',
            'zoho_contact_id' => 'contact-sync',
        ]);

        $this->actingAs($finance)->post(route('finance.zoho.sync'))->assertRedirect();
        $invoice = Invoice::query()->where('zoho_invoice_id', 'inv-sync')->firstOrFail();
        $this->assertSame('INV-SYNC', $invoice->number);
        $this->assertSame('5000.00', $invoice->total);
    }

    public function test_search_results_stay_on_this_desk(): void
    {
        $director = User::factory()->create(['role' => 'director']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-880',
            'legal_name' => 'Harbour Alignment Private Limited',
            'brand_name' => 'Harbour Alignment',
            'status' => 'active',
        ]);

        $response = $this->actingAs($director)->getJson('/search?q=Harbour+Alignment')->assertOk();
        $href = $response->json('results.0.href');

        $this->assertSame('/customers/'.$customer->id, $href);
    }

    public function test_closing_a_project_flags_renewal_to_the_senior_on_the_customer(): void
    {
        $senior = User::factory()->create(['role' => 'operations_manager', 'name' => 'Ops Manager']);
        $owner = User::factory()->create([
            'role' => 'consultant',
            'name' => 'Account Consultant',
            'manager_id' => $senior->id,
        ]);
        $closer = User::factory()->create(['role' => 'director']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-552',
            'legal_name' => 'Lotus Fans Private Limited',
            'brand_name' => 'Lotus Fans',
            'status' => 'active',
            'owner_id' => $owner->id,
        ]);
        $project = Project::query()->create([
            'customer_id' => $customer->id,
            'code' => 'PRJ-26-552',
            'name' => 'BIS for the fan',
            'status' => 'active',
            'owner_id' => $closer->id,
        ]);

        $this->actingAs($closer)->patch(route('projects.update', $project), [
            'status' => 'delivered',
            'priority' => 'medium',
            'health' => 'on_track',
            'owner_id' => $closer->id,
            'requires_renewal' => true,
            'renewal_months' => 12,
            'renewal_on' => '2027-06-01',
        ])->assertRedirect();

        $project->refresh();
        $this->assertTrue($project->requires_renewal);
        $this->assertSame($senior->id, $project->renewal_owner_id);
        $reminder = Reminder::query()->where('reminder_key', 'renewal-flag-'.$project->id)->first();
        $this->assertInstanceOf(Reminder::class, $reminder);
        $this->assertSame($senior->id, $reminder->user_id);
        $this->assertSame('renewal', $reminder->kind);

        $this->actingAs($closer)->patch(route('projects.update', $project), [
            'status' => 'delivered',
            'priority' => 'medium',
            'health' => 'on_track',
            'owner_id' => $closer->id,
            'requires_renewal' => false,
        ])->assertRedirect();

        $project->refresh();
        $this->assertFalse($project->requires_renewal);
        $this->assertNull($project->renewal_owner_id);
        $this->assertNull(Reminder::query()->where('reminder_key', 'renewal-flag-'.$project->id)->first());
    }

    public function test_the_dashboard_shows_the_share_of_leads_that_became_customers(): void
    {
        $director = User::factory()->create(['role' => 'director']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-441',
            'legal_name' => 'Converted Buyer Private Limited',
            'brand_name' => 'Converted Buyer',
            'status' => 'active',
        ]);

        foreach (['won', 'new', 'lost', 'quoted'] as $stage) {
            Lead::query()->create([
                'company' => 'Lead '.$stage,
                'contact_name' => 'Asha Rao',
                'source' => 'inbound',
                'stage' => $stage,
                'estimated_value' => 1000,
                'owner_id' => $director->id,
                'customer_id' => $stage === 'won' ? $customer->id : null,
            ]);
        }

        $this->actingAs($director)->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('rates.0.key', 'leads')
                ->where('rates.0.part', 1)
                ->where('rates.0.whole', 4)
                ->where('rates.0.percent', 25)
                ->has('rates', 8));
    }

    public function test_a_client_project_holds_testing_certification_renewal_amc_and_other_work(): void
    {
        $director = User::factory()->create(['role' => 'director']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-991',
            'legal_name' => 'Paperkite Toys Private Limited',
            'brand_name' => 'Paperkite',
            'status' => 'active',
        ]);

        $this->actingAs($director)->post(route('projects.store'), [
            'customer_id' => $customer->id,
            'name' => 'Toys BIS engagement',
            'summary' => 'The work we do for Paperkite',
            'status' => 'active',
            'priority' => 'high',
            'health' => 'on_track',
            'owner_id' => $director->id,
            'parts' => ['testing', 'certification', 'renewal', 'amc', 'other'],
            'other_title' => 'Factory visit',
        ])->assertRedirect();

        $project = Project::query()->where('name', 'Toys BIS engagement')->firstOrFail();
        $this->assertTrue($project->requires_renewal);
        $this->assertSame(
            ['testing', 'certification', 'renewal', 'amc', 'other'],
            $project->parts()->orderBy('id')->pluck('kind')->all(),
        );
        $this->assertSame('Factory visit', $project->parts()->where('kind', 'other')->value('title'));

        $amc = $project->parts()->where('kind', 'amc')->firstOrFail();
        $this->actingAs($director)->patch(route('project-parts.update', $amc), [
            'status' => 'doing',
            'notes' => 'Annual visit',
            'due_on' => '2027-01-15',
        ])->assertRedirect();
        $amc->refresh();
        $this->assertSame('doing', $amc->status);
        $this->assertSame('Annual visit', $amc->notes);
        $this->assertSame('2027-01-15', $amc->due_on?->toDateString());

        $this->actingAs($director)->post(route('projects.store'), [
            'customer_id' => $customer->id,
            'name' => 'Missing other name',
            'status' => 'active',
            'priority' => 'medium',
            'health' => 'on_track',
            'owner_id' => $director->id,
            'parts' => ['other'],
        ])->assertSessionHasErrors('other_title');
    }

    public function test_two_labs_can_share_a_standard_and_the_chosen_lab_is_assigned_to_the_customer(): void
    {
        Storage::fake('local');
        $coordinator = User::factory()->create(['role' => 'lab_coordinator']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-987',
            'legal_name' => 'Paperkite Toys Private Limited',
            'brand_name' => 'Paperkite',
            'status' => 'active',
        ]);
        $bharat = Lab::query()->create([
            'name' => 'Bharat Test House',
            'code' => 'BTH-9873',
            'city' => 'Gurugram',
            'active' => true,
        ]);
        $ohm = Lab::query()->create([
            'name' => 'Ohm Lab',
            'code' => 'OHM',
            'city' => 'Noida',
            'active' => true,
        ]);
        $standard = Standard::query()->create([
            'code' => 'IS 9873-1',
            'title' => 'Safety of toys, mechanical and physical',
            'family' => 'Safety',
            'scheme' => 'BIS',
            'summary' => 'Mechanical and physical safety of toys, part 1.',
        ]);
        LabPrice::query()->create([
            'lab_id' => $ohm->id,
            'standard_id' => $standard->id,
            'price' => 29000,
            'tat_days' => 15,
            'accredited' => true,
        ]);
        LabPrice::query()->create([
            'lab_id' => $bharat->id,
            'standard_id' => $standard->id,
            'price' => 31000,
            'tat_days' => 10,
            'accredited' => true,
        ]);

        $sheet = $this->actingAs($coordinator)->get(route('labs.standards.download', $standard));
        $sheet->assertOk();
        $this->assertStringStartsWith('%PDF', $sheet->getContent());

        $this->actingAs($coordinator)->post(route('labs.standards.file', $standard), [
            'file' => UploadedFile::fake()->create('is-9873-1.pdf', 12, 'application/pdf'),
        ])->assertRedirect();
        $standard->refresh();
        $this->assertIsString($standard->file_path);
        Storage::disk('local')->assertExists($standard->file_path);

        $this->actingAs($coordinator)->post(route('testing.store'), [
            'customer_id' => $customer->id,
            'standard_id' => $standard->id,
            'lab_id' => $bharat->id,
            'status' => 'intake',
            'sample_condition' => 'pending',
            'quoted_price' => 31000,
            'lab_cost' => 1,
            'owner_id' => $coordinator->id,
        ])->assertRedirect();

        $order = TestOrder::query()->firstOrFail();
        $this->assertSame($customer->id, $order->customer_id);
        $this->assertSame($bharat->id, $order->lab_id);
        $this->assertSame($standard->id, $order->standard_id);
        $this->assertSame('31000.00', $order->lab_cost);
        $this->assertNotNull($order->due_on);
    }

    public function test_a_typed_format_that_is_missing_can_be_added_to_the_library(): void
    {
        $finance = User::factory()->create(['role' => 'finance']);
        $consultant = User::factory()->create(['role' => 'consultant']);

        $this->actingAs($consultant)->post(route('library.store'), [
            'name' => 'Toy safety desk',
            'kind' => 'testing',
            'for_quote' => true,
        ])->assertForbidden();

        $this->actingAs($finance)->post(route('library.store'), [
            'name' => '  Toy safety desk  ',
            'kind' => 'testing',
            'for_quote' => true,
        ])->assertRedirect();

        $template = QuotationTemplate::query()->where('name', 'Toy safety desk')->firstOrFail();
        $this->assertSame('testing', $template->kind);
        $this->assertTrue($template->customized);
        $this->assertTrue($template->active);
        $this->assertSame('Toy safety desk', $template->service_name);

        $this->actingAs($finance)->post(route('library.store'), [
            'name' => 'toy safety desk',
            'kind' => 'consulting',
            'for_quote' => true,
        ])->assertRedirect();

        $this->assertSame(1, QuotationTemplate::query()->where('service_name', 'Toy safety desk')->count());
        $this->assertSame('testing', $template->fresh()?->kind);
    }

    public function test_the_admin_sees_who_handles_testing_and_who_brought_the_business(): void
    {
        $director = User::factory()->create(['role' => 'director', 'name' => 'Desk Admin']);
        $finance = User::factory()->create(['role' => 'finance', 'name' => 'Books']);
        $manager = User::factory()->create([
            'role' => 'operations_manager',
            'name' => 'Team Lead',
            'title' => 'Operations manager',
        ]);
        $executive = User::factory()->create([
            'role' => 'operations_executive',
            'name' => 'Case Owner',
            'title' => 'Operations executive',
            'manager_id' => $manager->id,
        ]);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-910',
            'legal_name' => 'Handled Goods Private Limited',
            'brand_name' => 'Handled Goods',
            'status' => 'active',
            'owner_id' => $executive->id,
        ]);
        $lab = Lab::query()->create(['name' => 'North Lab', 'code' => 'NLB2', 'city' => 'Noida', 'active' => true]);
        $standard = Standard::query()->create([
            'code' => 'IS 9873',
            'title' => 'Toy safety',
            'family' => 'Safety',
            'scheme' => 'BIS',
        ]);
        LabPrice::query()->create([
            'lab_id' => $lab->id,
            'standard_id' => $standard->id,
            'price' => 18000,
            'tat_days' => 10,
        ]);
        Lead::query()->create([
            'company' => 'Handled Goods',
            'contact_name' => 'Asha',
            'source' => 'referral',
            'stage' => 'won',
            'estimated_value' => 50000,
            'owner_id' => $executive->id,
            'customer_id' => $customer->id,
        ]);
        Quotation::query()->create([
            'number' => 'QT-26-910',
            'customer_id' => $customer->id,
            'owner_id' => $executive->id,
            'status' => 'accepted',
            'issue_date' => today(),
            'valid_until' => today()->addMonth(),
            'subject' => 'Won testing',
            'currency' => 'USD',
            'exchange_rate' => 80,
            'total' => 100,
        ]);

        $this->actingAs($executive)->post(route('testing.store'), [
            'customer_id' => $customer->id,
            'standard_id' => $standard->id,
            'lab_id' => $lab->id,
            'status' => 'intake',
            'sample_condition' => 'pending',
            'quoted_price' => 20000,
            'lab_cost' => 18000,
            'owner_id' => $executive->id,
        ])->assertRedirect();

        $this->actingAs($finance)->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('attribution', 0));

        $this->actingAs($director)->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('attribution', 1)
                ->where('attribution.0.name', 'Team Lead')
                ->where('attribution.0.tests', 1)
                ->where('attribution.0.test_value', 20000)
                ->where('attribution.0.customers', 1)
                ->where('attribution.0.accepted_value', 8000)
                ->where('attribution.0.won', 1)
                ->where('attribution.0.people.0.name', 'Case Owner'));

        $this->actingAs($director)->get(route('testing.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('orders.0.handler', 'Case Owner')
                ->where('orders.0.team_manager', 'Team Lead')
                ->where('orders.0.lab.name', 'North Lab'));
    }

    public function test_any_signed_in_person_can_search_and_scan_a_sample_qr(): void
    {
        $finance = User::factory()->create(['role' => 'finance', 'name' => 'Meera Shah']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-880',
            'legal_name' => 'Marked Goods Private Limited',
            'brand_name' => 'Marked Goods',
            'status' => 'active',
        ]);
        $sample = Sample::query()->create([
            'code' => 'SMP-26-880',
            'trf_number' => 'TST-26-880',
            'customer_id' => $customer->id,
            'status' => 'awaited',
            'description' => 'Toy sample',
            'condition' => 'pending',
            'quantity' => 1,
        ]);

        $this->actingAs($finance)
            ->getJson(route('search', ['q' => 'SMP-26-880']))
            ->assertOk()
            ->assertJsonPath('results.0.kind', 'Sample')
            ->assertJsonPath('results.0.title', 'SMP-26-880')
            ->assertJsonPath('results.0.href', '/scan/SMP-26-880');

        $this->actingAs($finance)
            ->get(route('samples.scan.show', ['code' => 'SMP-26-880']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('samples/scan')
                ->where('sample.code', 'SMP-26-880')
                ->where('sample.customer', 'Marked Goods')
                ->where('sample.scanner', 'Meera Shah')
                ->where('sample.scans.0.name', 'Meera Shah'));

        $this->assertTrue(
            $sample->movements()->where('user_id', $finance->id)->where('note', 'like', '%authenticated by Meera Shah%')->exists(),
        );
    }

    public function test_customer_lookup_searches_the_customer_record(): void
    {
        $director = User::factory()->create(['role' => 'director']);
        Customer::query()->create([
            'code' => 'CUS-26-880',
            'legal_name' => 'Harbour Alignment Private Limited',
            'brand_name' => 'Harbour Alignment',
            'city' => 'Pune',
            'status' => 'active',
        ]);

        $this->actingAs($director)
            ->getJson(route('customers.lookup', ['q' => 'Harbour']))
            ->assertOk()
            ->assertJsonPath('options.0.label', 'Harbour Alignment')
            ->assertJsonPath('options.0.hint', 'CUS-26-880 · Harbour Alignment Private Limited · Pune');
    }

    public function test_a_quote_can_be_shared_for_several_services(): void
    {
        $finance = User::factory()->create(['role' => 'finance']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-441',
            'legal_name' => 'Harbor Appliances Private Limited',
            'brand_name' => 'Harbor',
            'status' => 'active',
            'city' => 'Pune',
        ]);
        $lead = Lead::query()->create([
            'company' => 'Harbor Appliances',
            'contact_name' => 'Meera',
            'source' => 'inbound',
            'stage' => 'qualified',
            'owner_id' => $finance->id,
            'customer_id' => $customer->id,
        ]);

        $this->actingAs($finance)->post(route('quotations.store'), [
            'customer_id' => $customer->id,
            'lead_id' => $lead->id,
            'status' => 'draft',
            'issue_date' => '2026-12-08',
            'valid_until' => '2027-01-08',
            'subject' => 'BIS CRS, WPC ETA, Product safety',
            'services' => [
                ['section' => 'consulting', 'name' => 'BIS CRS'],
                ['section' => 'consulting', 'name' => 'WPC ETA'],
                ['section' => 'testing', 'name' => 'Product safety'],
            ],
            'items' => [[
                'description' => 'Consultancy and the safety test',
                'qty' => 1,
                'unit_price' => 50000,
                'tat_days' => 20,
            ]],
        ])->assertRedirect();

        $quotation = Quotation::query()->firstOrFail();
        $this->assertSame($customer->id, $quotation->customer_id);
        $this->assertSame($lead->id, $quotation->lead_id);
        $this->assertSame('Consulting, Testing', $quotation->service_name);
        $this->assertSame([
            ['section' => 'consulting', 'name' => 'BIS CRS'],
            ['section' => 'consulting', 'name' => 'WPC ETA'],
            ['section' => 'testing', 'name' => 'Product safety'],
        ], $quotation->quoted_services);

        $quotation->forceFill([
            'share_token' => 'share-several-services',
            'status' => 'sent',
        ])->save();

        $this->get(route('quotations.public', 'share-several-services'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('quotation.services', ['BIS CRS', 'WPC ETA', 'Product safety'])
                ->where('quotation.customer.brand_name', 'Harbor'));
    }

    public function test_a_lead_needs_a_company_and_a_name_and_can_add_a_missing_source_or_city(): void
    {
        $director = User::factory()->create(['role' => 'director']);

        $this->actingAs($director)->post(route('leads.store'), [
            'company' => '',
            'contact_name' => '',
            'source' => 'inbound',
            'stage' => 'new',
            'estimated_value' => 0,
            'owner_id' => $director->id,
        ])->assertSessionHasErrors(['company', 'contact_name']);

        $this->actingAs($director)->post(route('leads.store'), [
            'company' => 'Northwind',
            'contact_name' => 'Reema Kapoor',
            'source' => 'IndiaMart',
            'stage' => 'new',
            'estimated_value' => 1000,
            'owner_id' => $director->id,
            'city' => 'Gurugram',
            'country' => 'India',
            'project_type' => 'BIS CRS',
        ])->assertSessionHasErrors('source');

        $this->actingAs($director)->post(route('leads.options'), [
            'kind' => 'source',
            'name' => 'IndiaMart',
        ])->assertRedirect();
        $this->actingAs($director)->post(route('leads.options'), [
            'kind' => 'city',
            'name' => 'Sri City',
        ])->assertRedirect();

        $this->actingAs($director)->post(route('leads.store'), [
            'company' => 'Northwind',
            'contact_name' => 'Reema Kapoor',
            'source' => 'IndiaMart',
            'stage' => 'new',
            'estimated_value' => 1000,
            'owner_id' => $director->id,
            'city' => 'Sri City',
            'country' => 'India',
            'project_type' => 'BIS CRS',
        ])->assertRedirect();

        $this->assertDatabaseHas('leads', [
            'company' => 'Northwind',
            'contact_name' => 'Reema Kapoor',
            'source' => 'IndiaMart',
            'city' => 'Sri City',
            'country' => 'India',
            'project_type' => 'BIS CRS',
        ]);

        $this->actingAs($director)->get(route('leads.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('lists.sources', function (mixed $sources): bool {
                    if (! $sources instanceof Collection) {
                        return false;
                    }

                    return $sources->contains(function (mixed $source): bool {
                        return is_array($source) && ($source['value'] ?? null) === 'IndiaMart';
                    });
                })
                ->where('lists.cities', function (mixed $cities): bool {
                    return $cities instanceof Collection
                        && $cities->contains('Sri City')
                        && $cities->contains('Gurugram');
                })
                ->where('lists.services', function (mixed $services): bool {
                    return $services instanceof Collection && $services->contains('BIS CRS');
                }));
    }

    public function test_a_template_sheet_is_shared_and_the_upload_is_saved_on_the_customer(): void
    {
        Storage::fake('local');
        $director = User::factory()->create(['role' => 'director']);
        $customer = Customer::query()->create([
            'code' => 'CUS-26-552',
            'legal_name' => 'Harbor Appliances Private Limited',
            'brand_name' => 'Harbor',
            'status' => 'active',
        ]);
        $this->actingAs($director)->post(route('projects.store'), [
            'customer_id' => $customer->id,
            'name' => 'Adapter engagement',
            'status' => 'active',
            'priority' => 'medium',
            'health' => 'on_track',
            'owner_id' => $director->id,
            'parts' => ['testing', 'certification'],
        ])->assertRedirect();
        $project = Project::query()->where('name', 'Adapter engagement')->firstOrFail();
        $lab = Lab::query()->create([
            'name' => 'Bharat Test House',
            'code' => 'BTH-DOC',
            'city' => 'Gurugram',
            'active' => true,
        ]);
        $standard = Standard::query()->create([
            'code' => 'IS 13252-1',
            'title' => 'Information technology equipment safety',
            'family' => 'Safety',
            'scheme' => 'BIS',
            'summary' => 'Safety of adapters.',
        ]);
        $order = TestOrder::query()->create([
            'code' => 'TST-26-552',
            'customer_id' => $customer->id,
            'project_id' => $project->id,
            'standard_id' => $standard->id,
            'lab_id' => $lab->id,
            'status' => 'intake',
            'sample_condition' => 'pending',
            'quoted_price' => 31000,
            'lab_cost' => 29000,
            'owner_id' => $director->id,
        ]);

        $this->actingAs($director)->post(route('documents.store'), [
            'customer_id' => $customer->id,
            'project_id' => $project->id,
            'test_order_id' => $order->id,
            'title' => 'BIS CRS documents',
            'category' => 'BIS CRS',
            'items' => [
                'GST registration certificate',
                'Company PAN',
                'Product specification and user manual',
            ],
        ])->assertRedirect();

        $sheet = DocumentRequest::query()->where('test_order_id', $order->id)->firstOrFail();
        $this->assertSame($customer->id, $sheet->customer_id);
        $this->assertSame($project->id, $sheet->project_id);
        $this->assertIsString($sheet->share_token);
        $this->assertSame('sent', $sheet->status);

        $this->get(route('documents.public', $sheet->share_token))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('sheet.customer', 'Harbor')
                ->where('sheet.title', 'BIS CRS documents')
                ->has('sheet.items', 3)
                ->where('sheet.items.0.name', 'GST registration certificate'));

        $item = $sheet->items()->where('name', 'GST registration certificate')->firstOrFail();
        $this->post(route('documents.public.store', $sheet->share_token), [
            'item_id' => $item->id,
            'file' => UploadedFile::fake()->create('gst.pdf', 20, 'application/pdf'),
        ])->assertRedirect();

        $item->refresh();
        $sheet->refresh();
        $this->assertTrue($item->received);
        $this->assertSame('gst.pdf', $item->file_name);
        $this->assertNotNull($item->drive_node_id);
        $this->assertSame('partial', $sheet->status);
        $node = DriveNode::query()->find($item->drive_node_id);
        $this->assertInstanceOf(DriveNode::class, $node);
        $this->assertSame($customer->id, $node->customer_id);
        $this->assertIsString($node->disk_path);
        Storage::disk('local')->assertExists($node->disk_path);

        $this->actingAs($director)->get(route('customers.show', $customer))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('customer.document_requests.0.customer_id', $customer->id)
                ->where('customer.document_requests.0.test_order_id', $order->id));

        $this->actingAs($director)->get(route('projects.show', $project))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('project.document_requests.0.id', $sheet->id)
                ->where('project.document_requests.0.items.0.received', true));

        $this->actingAs($director)->post(route('documents.store'), [
            'customer_id' => $customer->id,
            'test_order_id' => $order->id,
            'title' => 'Again',
            'items' => ['Company PAN'],
        ])->assertRedirect();
        $this->assertSame(1, DocumentRequest::query()->where('test_order_id', $order->id)->count());
    }
}
