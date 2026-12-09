<?php

namespace App\Http\Controllers;

use App\Models\Certification;
use App\Models\Customer;
use App\Models\Invoice;
use App\Models\Lead;
use App\Models\Project;
use App\Models\Quotation;
use App\Models\Sample;
use App\Models\TestOrder;
use App\Models\User;
use Illuminate\Http\Request;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\XLSX\Writer;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class AdminExportController extends Controller
{
    public function __invoke(Request $request): BinaryFileResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User && $user->role === 'director', 403);

        $path = tempnam(sys_get_temp_dir(), 'desk');
        abort_if($path === false, 500);
        $writer = new Writer;
        $writer->openToFile($path);

        $this->sheet($writer, 'Leads', ['Company', 'Contact', 'Email', 'Phone', 'City', 'Source', 'Service', 'Stage', 'Value', 'Owner'], Lead::query()->with('owner:id,name')->orderBy('company')->get()->map(fn (Lead $lead): array => [
            $lead->company,
            $lead->contact_name,
            $lead->email,
            $lead->phone,
            $lead->city,
            $lead->source,
            $lead->project_type,
            $lead->stage,
            $lead->estimated_value,
            $lead->owner?->name,
        ])->values()->all());

        $this->sheet($writer, 'Customers', ['Code', 'Brand', 'Legal name', 'City', 'Status', 'Owner'], Customer::query()->with('owner:id,name')->orderBy('brand_name')->get()->map(fn (Customer $customer): array => [
            $customer->code,
            $customer->brand_name,
            $customer->legal_name,
            $customer->city,
            $customer->status,
            $customer->owner?->name,
        ])->values()->all(), false);

        $this->sheet($writer, 'Projects', ['Code', 'Name', 'Customer', 'Status', 'Owner'], Project::query()->with(['customer:id,brand_name', 'owner:id,name'])->orderBy('code')->get()->map(fn (Project $project): array => [
            $project->code,
            $project->name,
            $project->customer?->brand_name,
            $project->status,
            $project->owner?->name,
        ])->values()->all(), false);

        $this->sheet($writer, 'Tests', ['Code', 'Customer', 'Standard', 'Laboratory', 'Status', 'Client price', 'Handled by'], TestOrder::query()->with(['customer:id,brand_name', 'standard:id,code', 'lab:id,name', 'owner:id,name'])->orderBy('code')->get()->map(fn (TestOrder $order): array => [
            $order->code,
            $order->customer?->brand_name,
            $order->standard?->code,
            $order->lab?->name,
            $order->status,
            $order->quoted_price,
            $order->owner?->name,
        ])->values()->all(), false);

        $this->sheet($writer, 'Quotations', ['Number', 'Customer', 'Subject', 'Status', 'Currency', 'Total'], Quotation::query()->with('customer:id,brand_name')->orderBy('number')->get()->map(fn (Quotation $quote): array => [
            $quote->number,
            $quote->customer?->brand_name,
            $quote->subject,
            $quote->status,
            $quote->currency,
            $quote->total,
        ])->values()->all(), false);

        $this->sheet($writer, 'Invoices', ['Number', 'Customer', 'Status', 'Total', 'Paid'], Invoice::query()->with('customer:id,brand_name')->orderBy('number')->get()->map(fn (Invoice $invoice): array => [
            $invoice->number,
            $invoice->customer?->brand_name,
            $invoice->status,
            $invoice->total,
            $invoice->amount_paid,
        ])->values()->all(), false);

        $this->sheet($writer, 'Certifications', ['Code', 'Customer', 'Scheme', 'Product', 'Stage'], Certification::query()->with('customer:id,brand_name')->orderBy('code')->get()->map(fn (Certification $file): array => [
            $file->code,
            $file->customer?->brand_name,
            $file->scheme,
            $file->product,
            $file->stage,
        ])->values()->all(), false);

        $this->sheet($writer, 'Samples', ['Code', 'Customer', 'Description', 'Status'], Sample::query()->with('customer:id,brand_name')->orderBy('code')->get()->map(fn (Sample $sample): array => [
            $sample->code,
            $sample->customer?->brand_name,
            $sample->description,
            $sample->status,
        ])->values()->all(), false);

        $this->sheet($writer, 'Accounts', ['Name', 'Email', 'Role', 'Title'], User::query()->orderBy('name')->get()->map(fn (User $account): array => [
            $account->name,
            $account->email,
            $account->role,
            $account->title,
        ])->values()->all(), false);

        $writer->close();

        return response()->download($path, 'instacertify-desk-'.now()->format('Y-m-d').'.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ])->deleteFileAfterSend(true);
    }

    /**
     * @param  list<string>  $headings
     * @param  array<int, array<int, string|int|float|null>>  $rows
     */
    private function sheet(Writer $writer, string $name, array $headings, array $rows, bool $first = true): void
    {
        $sheet = $first ? $writer->getCurrentSheet() : $writer->addNewSheetAndMakeItCurrent();
        $sheet->setName($name);
        $writer->addRow(Row::fromValues($headings));

        foreach ($rows as $row) {
            $writer->addRow(Row::fromValues(array_values($row)));
        }
    }
}
