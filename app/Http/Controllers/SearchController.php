<?php

namespace App\Http\Controllers;

use App\Models\Certification;
use App\Models\Customer;
use App\Models\Lead;
use App\Models\Project;
use App\Models\Quotation;
use App\Models\QuotationTemplate;
use App\Models\Sample;
use App\Models\TestOrder;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(403);
        }

        $q = trim((string) $request->query('q', ''));

        if ($q === '') {
            return response()->json(['results' => []]);
        }

        $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $q).'%';
        $results = [];

        if ($user->canModule('leads')) {
            foreach (
                $this->matchColumns(Lead::query(), ['company', 'contact_name', 'product_interest'], $like)
                    ->latest()
                    ->limit(4)
                    ->get(['id', 'company', 'contact_name', 'stage', 'estimated_value']) as $lead
            ) {
                $results[] = [
                    'kind' => 'Lead',
                    'id' => $lead->id,
                    'title' => $lead->company,
                    'subtitle' => $lead->contact_name,
                    'status' => $lead->stage,
                    'href' => route('leads.show', $lead, false),
                ];
            }
        }

        if ($user->canModule('customers')) {
            foreach (
                $this->matchColumns(Customer::query(), ['brand_name', 'legal_name', 'code', 'gstin'], $like)
                    ->orderBy('brand_name')
                    ->limit(4)
                    ->get(['id', 'code', 'brand_name', 'city', 'status']) as $customer
            ) {
                $results[] = [
                    'kind' => 'Customer',
                    'id' => $customer->id,
                    'title' => $customer->brand_name,
                    'subtitle' => trim(implode(' · ', array_filter([$customer->code, $customer->city]))),
                    'status' => $customer->status,
                    'href' => route('customers.show', $customer, false),
                ];
            }
        }

        if ($user->canModule('projects')) {
            foreach (
                $this->matchColumns(Project::query()->with('customer:id,brand_name'), ['name', 'code'], $like)
                    ->latest()
                    ->limit(4)
                    ->get(['id', 'code', 'name', 'status', 'customer_id']) as $project
            ) {
                $results[] = [
                    'kind' => 'Project',
                    'id' => $project->id,
                    'title' => $project->name,
                    'subtitle' => trim(implode(' · ', array_filter([$project->code, $project->customer?->brand_name]))),
                    'status' => $project->status,
                    'href' => route('projects.show', $project, false),
                ];
            }
        }

        if ($user->canModule('finance')) {
            foreach (
                $this->matchColumns(Quotation::query()->with('customer:id,brand_name'), ['number', 'subject', 'service_name'], $like)
                    ->latest('issue_date')
                    ->limit(4)
                    ->get(['id', 'number', 'subject', 'status', 'customer_id']) as $quote
            ) {
                $results[] = [
                    'kind' => 'Quotation',
                    'id' => $quote->id,
                    'title' => $quote->number.' · '.$quote->subject,
                    'subtitle' => $quote->customer instanceof Customer ? $quote->customer->brand_name : '',
                    'status' => $quote->status,
                    'href' => route('quotations.edit', $quote, false),
                ];
            }

            foreach (
                $this->matchColumns(QuotationTemplate::query()->where('active', true), ['name', 'family', 'standard'], $like)
                    ->orderBy('name')
                    ->limit(3)
                    ->get(['id', 'name', 'kind', 'family']) as $template
            ) {
                $results[] = [
                    'kind' => 'Format',
                    'id' => $template->id,
                    'title' => $template->name,
                    'subtitle' => trim(implode(' · ', array_filter([$template->kind, $template->family]))),
                    'status' => 'active',
                    'href' => route('library.show', $template, false),
                ];
            }
        }

        if ($user->canModule('certifications')) {
            foreach (
                $this->matchColumns(Certification::query()->with('customer:id,brand_name'), ['product', 'code', 'scheme'], $like)
                    ->latest()
                    ->limit(3)
                    ->get(['id', 'code', 'scheme', 'product', 'stage', 'customer_id']) as $cert
            ) {
                $results[] = [
                    'kind' => 'Certification',
                    'id' => $cert->id,
                    'title' => $cert->product,
                    'subtitle' => trim(implode(' · ', array_filter([$cert->code, $cert->scheme, $cert->customer?->brand_name]))),
                    'status' => $cert->stage,
                    'href' => route('certifications.show', $cert, false),
                ];
            }
        }

        foreach (
            $this->matchColumns(Sample::query()->with('customer:id,brand_name'), ['code', 'trf_number'], $like)
                ->latest()
                ->limit(4)
                ->get(['id', 'code', 'trf_number', 'description', 'status', 'customer_id']) as $sample
        ) {
            $results[] = [
                'kind' => 'Sample',
                'id' => $sample->id,
                'title' => $sample->code,
                'subtitle' => trim(implode(' · ', array_filter([$sample->trf_number, $sample->customer?->brand_name, $sample->description]))),
                'status' => $sample->status,
                'href' => route('samples.scan.show', ['code' => $sample->code], false),
            ];
        }

        if ($user->canModule('testing')) {
            foreach (
                $this->matchColumns(TestOrder::query()->with(['customer:id,brand_name', 'standard:id,code']), ['code', 'sample_code'], $like)
                    ->latest()
                    ->limit(3)
                    ->get(['id', 'code', 'status', 'customer_id', 'standard_id']) as $order
            ) {
                $results[] = [
                    'kind' => 'Test',
                    'id' => $order->id,
                    'title' => $order->code,
                    'subtitle' => trim(implode(' · ', array_filter([$order->customer?->brand_name, $order->standard?->code]))),
                    'status' => $order->status,
                    'href' => route('testing.index', absolute: false),
                ];
            }
        }

        return response()->json(['results' => array_slice($results, 0, 18)]);
    }

    /**
     * @template TModel of \Illuminate\Database\Eloquent\Model
     *
     * @param  Builder<TModel>  $query
     * @param  list<string>  $columns
     * @return Builder<TModel>
     */
    private function matchColumns(Builder $query, array $columns, string $like): Builder
    {
        return $query->where(function (Builder $nested) use ($columns, $like) {
            foreach ($columns as $index => $column) {
                if ($index === 0) {
                    $nested->whereLike($column, $like);
                } else {
                    $nested->orWhereLike($column, $like);
                }
            }
        });
    }
}
