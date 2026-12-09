<?php

use App\Http\Controllers\CalendarController;
use App\Http\Controllers\CertificationController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DocumentRequestController;
use App\Http\Controllers\DocumentShareController;
use App\Http\Controllers\DriveController;
use App\Http\Controllers\ExchangeRateController;
use App\Http\Controllers\FinanceController;
use App\Http\Controllers\KnowledgeController;
use App\Http\Controllers\LabController;
use App\Http\Controllers\LeadController;
use App\Http\Controllers\LibraryController;
use App\Http\Controllers\OperationsController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\QuotationShareController;
use App\Http\Controllers\ReminderController;
use App\Http\Controllers\SampleController;
use App\Http\Controllers\SampleScanController;
use App\Http\Controllers\SearchController;
use App\Http\Controllers\SeoController;
use App\Http\Controllers\TeamController;
use App\Http\Controllers\TestOrderController;
use App\Http\Controllers\TestRequestShareController;
use App\Http\Controllers\WorkCategoryController;
use App\Models\DriveNode;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware('throttle:30,1')->group(function () {
    Route::get('q/{token}', [QuotationShareController::class, 'show'])->name('quotations.public');
    Route::post('q/{token}', [QuotationShareController::class, 'decide'])->name('quotations.decide');
    Route::get('q/{token}/pdf', [QuotationShareController::class, 'pdf'])->name('quotations.public.pdf');
    Route::get('t/{token}', [TestRequestShareController::class, 'show'])->name('testing.public');
    Route::post('t/{token}', [TestRequestShareController::class, 'store'])->name('testing.product');
    Route::get('d/{token}', [DocumentShareController::class, 'show'])->name('documents.public');
    Route::post('d/{token}', [DocumentShareController::class, 'store'])->name('documents.public.store');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('search', [SearchController::class, 'index'])->name('search');
    Route::post('reminders/dispatch', [ReminderController::class, 'store'])->name('reminders.dispatch');

    Route::get('leads/lookup', [LeadController::class, 'lookup'])->name('leads.lookup');
    Route::get('leads', [LeadController::class, 'index'])->name('leads.index');
    Route::post('leads/options', [LeadController::class, 'storeOption'])->name('leads.options');
    Route::post('leads', [LeadController::class, 'store'])->name('leads.store');
    Route::get('leads/{lead}', [LeadController::class, 'show'])->name('leads.show');
    Route::patch('leads/{lead}', [LeadController::class, 'update'])->name('leads.update');
    Route::post('leads/{lead}/notes', [LeadController::class, 'noteStore'])->name('leads.notes');
    Route::post('leads/{lead}/convert', [LeadController::class, 'convert'])->name('leads.convert');
    Route::post('leads/{lead}/quote', [LeadController::class, 'quote'])->name('leads.quote');

    Route::get('customers/lookup', [CustomerController::class, 'lookup'])->name('customers.lookup');
    Route::get('customers', [CustomerController::class, 'index'])->name('customers.index');
    Route::post('customers', [CustomerController::class, 'store'])->name('customers.store');
    Route::get('customers/{customer}', [CustomerController::class, 'show'])->name('customers.show');
    Route::patch('customers/{customer}', [CustomerController::class, 'update'])->name('customers.update');
    Route::post('customers/{customer}/contacts', [CustomerController::class, 'storeContact'])->name('customers.contacts.store');
    Route::post('customers/{customer}/drive/folders', [DriveController::class, 'storeFolder'])->name('drive.folders.store');
    Route::post('customers/{customer}/drive/files', [DriveController::class, 'storeFile'])->name('drive.files.store');
    Route::get('drive/{node}/download', [DriveController::class, 'download'])->name('drive.download');
    Route::delete('drive/{node}', [DriveController::class, 'destroy'])->name('drive.destroy');

    Route::get('projects', [ProjectController::class, 'index'])->name('projects.index');
    Route::post('projects', [ProjectController::class, 'store'])->name('projects.store');
    Route::get('projects/{project}', [ProjectController::class, 'show'])->name('projects.show');
    Route::patch('projects/{project}', [ProjectController::class, 'update'])->name('projects.update');
    Route::post('projects/{project}/tasks', [ProjectController::class, 'storeTask'])->name('projects.tasks.store');
    Route::post('projects/{project}/time', [ProjectController::class, 'storeTime'])->name('projects.time.store');
    Route::post('projects/{project}/parts', [ProjectController::class, 'storePart'])->name('projects.parts.store');
    Route::patch('project-parts/{part}', [ProjectController::class, 'updatePart'])->name('project-parts.update');
    Route::post('work-categories', [WorkCategoryController::class, 'store'])->name('work-categories.store');
    Route::patch('work-categories/{category}', [WorkCategoryController::class, 'update'])->name('work-categories.update');
    Route::patch('tasks/{task}', [ProjectController::class, 'updateTask'])->name('tasks.update');

    Route::get('testing', [TestOrderController::class, 'index'])->name('testing.index');
    Route::post('testing', [TestOrderController::class, 'store'])->name('testing.store');
    Route::patch('testing/{testOrder}', [TestOrderController::class, 'update'])->name('testing.update');
    Route::post('testing/{testOrder}/share', [TestOrderController::class, 'share'])->name('testing.share');
    Route::get('testing/{testOrder}/labels', [TestOrderController::class, 'labels'])->name('testing.labels');
    Route::post('testing/{testOrder}/labels', [TestOrderController::class, 'addLabel'])->name('testing.labels.store');

    Route::get('labs', [LabController::class, 'index'])->name('labs.index');
    Route::post('labs', [LabController::class, 'store'])->name('labs.store');
    Route::post('labs/prices', [LabController::class, 'storePrice'])->name('labs.prices.store');
    Route::get('labs/standards/{standard}/download', [LabController::class, 'download'])->name('labs.standards.download');
    Route::post('labs/standards/{standard}/file', [LabController::class, 'storeFile'])->name('labs.standards.file');

    Route::get('certifications', [CertificationController::class, 'index'])->name('certifications.index');
    Route::post('certifications', [CertificationController::class, 'store'])->name('certifications.store');
    Route::get('certifications/{certification}', [CertificationController::class, 'show'])->name('certifications.show');
    Route::patch('certifications/{certification}', [CertificationController::class, 'update'])->name('certifications.update');
    Route::patch('certification-steps/{step}', [CertificationController::class, 'updateStep'])->name('certifications.steps.update');

    Route::get('team', [TeamController::class, 'index'])->name('team.index');
    Route::patch('team/{member}', [TeamController::class, 'update'])->name('team.update');
    Route::get('operations', [OperationsController::class, 'index'])->name('operations.index');
    Route::get('seo', [SeoController::class, 'index'])->name('seo.index');
    Route::post('seo', [SeoController::class, 'store'])->name('seo.store');
    Route::patch('seo/{seoEntry}', [SeoController::class, 'update'])->name('seo.update');
    Route::get('calendar', [CalendarController::class, 'index'])->name('calendar.index');

    Route::get('library', [LibraryController::class, 'index'])->name('library.index');
    Route::post('library', [LibraryController::class, 'store'])->name('library.store');
    Route::get('library/{template}', [LibraryController::class, 'show'])->name('library.show');
    Route::patch('library/{template}', [LibraryController::class, 'update'])->name('library.update');

    Route::get('scan', [SampleScanController::class, 'index'])->name('samples.scan');
    Route::get('scan/{code}', [SampleScanController::class, 'show'])->where('code', '[A-Za-z0-9\-]+')->name('samples.scan.show');
    Route::get('samples', [SampleController::class, 'index'])->name('samples.index');
    Route::post('samples', [SampleController::class, 'store'])->name('samples.store');
    Route::patch('samples/{sample}', [SampleController::class, 'update'])->name('samples.update');

    Route::get('documents', [DocumentRequestController::class, 'index'])->name('documents.index');
    Route::post('documents', [DocumentRequestController::class, 'store'])->name('documents.store');
    Route::patch('documents/{documentRequest}', [DocumentRequestController::class, 'update'])->name('documents.update');
    Route::patch('document-items/{documentRequestItem}', [DocumentRequestController::class, 'updateItem'])->name('documents.items.update');

    Route::get('quotations', [FinanceController::class, 'quotations'])->name('quotations.index');
    Route::get('finance', [FinanceController::class, 'index'])->name('finance.index');
    Route::get('settings/exchange', [ExchangeRateController::class, 'index'])->name('exchange.index');
    Route::post('settings/exchange', [ExchangeRateController::class, 'store'])->name('exchange.store');
    Route::post('finance/zoho/sync', [FinanceController::class, 'syncBooks'])->name('finance.zoho.sync');
    Route::post('finance/quotations/{quotation}/share', [FinanceController::class, 'share'])->name('quotations.share');
    Route::patch('finance/quotations/{quotation}/status', [FinanceController::class, 'updateStatus'])->name('quotations.status');
    Route::post('finance/quotations/{quotation}/project', [FinanceController::class, 'projectFromQuote'])->name('quotations.project');
    Route::get('finance/quotations/create', [FinanceController::class, 'createQuote'])->name('quotations.create');
    Route::post('finance/quotations', [FinanceController::class, 'storeQuote'])->name('quotations.store');
    Route::get('finance/quotations/{quotation}', [FinanceController::class, 'editQuote'])->name('quotations.edit');
    Route::put('finance/quotations/{quotation}', [FinanceController::class, 'updateQuote'])->name('quotations.update');
    Route::get('finance/quotations/{quotation}/pdf', [FinanceController::class, 'pdf'])->name('quotations.pdf');
    Route::post('finance/quotations/{quotation}/file', [FinanceController::class, 'fileQuote'])->name('quotations.file');
    Route::post('finance/quotations/{quotation}/zoho', [FinanceController::class, 'zohoEstimate'])->name('quotations.zoho');
    Route::post('finance/quotations/{quotation}/proforma', [FinanceController::class, 'proformaFromQuote'])->name('quotations.proforma');
    Route::post('finance/quotations/{quotation}/invoice', [FinanceController::class, 'invoiceFromQuote'])->name('quotations.invoice');
    Route::get('finance/invoices/{invoice}/pdf', [FinanceController::class, 'invoicePdf'])->name('invoices.pdf');
    Route::post('finance/payments', [FinanceController::class, 'storePayment'])->name('payments.store');

    Route::get('knowledge', [KnowledgeController::class, 'index'])->name('knowledge.index');
    Route::post('knowledge', [KnowledgeController::class, 'store'])->name('knowledge.store');
    Route::get('knowledge/{article:slug}', [KnowledgeController::class, 'show'])->name('knowledge.show');
    Route::put('knowledge/{article:slug}', [KnowledgeController::class, 'update'])->name('knowledge.update');
});

Route::bind('node', fn (string $value): DriveNode => DriveNode::query()->findOrFail($value));

require __DIR__.'/settings.php';
