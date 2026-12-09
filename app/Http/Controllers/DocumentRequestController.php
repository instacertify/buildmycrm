<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Certification;
use App\Models\Customer;
use App\Models\DocumentRequest;
use App\Models\DocumentRequestItem;
use App\Models\Project;
use App\Models\TestOrder;
use App\Support\ActivityLogger;
use App\Support\Catalog;
use App\Support\Sequences;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class DocumentRequestController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $this->authorizeModule('customers');

        return Inertia::render('documents/index', [
            'requests' => DocumentRequest::query()
                ->with(['customer:id,brand_name', 'project:id,code', 'certification:id,code,scheme,subtype', 'testOrder:id,code', 'items'])
                ->latest()
                ->get(),
            'customers' => Customer::query()->orderBy('brand_name')->get(['id', 'brand_name']),
            'projects' => Project::query()->orderBy('code')->get(['id', 'code', 'name', 'customer_id']),
            'tests' => TestOrder::query()->orderBy('code')->get(['id', 'code', 'customer_id', 'project_id']),
            'certifications' => Certification::query()
                ->select(['id', 'code', 'customer_id', 'scheme', 'subtype', 'product'])
                ->withExists('documentRequest')
                ->orderBy('code')
                ->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorizeModule('customers', true);
        $data = $request->validate([
            'customer_id' => ['required', 'exists:customers,id'],
            'project_id' => ['nullable', 'exists:projects,id'],
            'certification_id' => ['nullable', 'exists:certifications,id'],
            'test_order_id' => ['nullable', 'exists:test_orders,id'],
            'title' => ['required', 'string', 'max:180'],
            'category' => ['nullable', 'string', 'max:80'],
            'due_on' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*' => ['required', 'string', 'max:180'],
        ]);

        $customerId = (int) $data['customer_id'];
        $certificationId = $data['certification_id'] ?? null;
        $certification = is_numeric($certificationId) ? Certification::query()->find((int) $certificationId) : null;
        $testId = $data['test_order_id'] ?? null;
        $test = is_numeric($testId) ? TestOrder::query()->find((int) $testId) : null;
        $projectId = $data['project_id'] ?? null;
        $project = is_numeric($projectId) ? Project::query()->find((int) $projectId) : null;

        if ($project instanceof Project && $project->customer_id !== $customerId) {
            throw ValidationException::withMessages([
                'project_id' => 'The project has to belong to this customer.',
            ]);
        }

        if ($certification instanceof Certification) {
            if ($certification->customer_id !== $customerId) {
                throw ValidationException::withMessages([
                    'certification_id' => 'The certification has to belong to this customer.',
                ]);
            }

            if (DocumentRequest::query()->where('certification_id', $certification->id)->exists()) {
                $this->toast('This certification already has its document list on the customer.');

                return back();
            }

            $projectId = $projectId ?? $certification->project_id;
            $data['category'] = $data['category'] ?? trim($certification->scheme.' '.($certification->subtype ?? ''));
        }

        if ($test instanceof TestOrder) {
            if ($test->customer_id !== $customerId) {
                throw ValidationException::withMessages([
                    'test_order_id' => 'The test has to belong to this customer.',
                ]);
            }

            if (DocumentRequest::query()->where('test_order_id', $test->id)->exists()) {
                $this->toast('This test already has its document list on the customer.');

                return back();
            }

            $projectId = $projectId ?? $test->project_id;
        }

        $record = DocumentRequest::query()->create([
            'code' => Sequences::next('DR', DocumentRequest::class, 'code'),
            'share_token' => Str::random(48),
            'customer_id' => $customerId,
            'project_id' => $projectId,
            'certification_id' => $certification instanceof Certification ? $certification->id : null,
            'test_order_id' => $test instanceof TestOrder ? $test->id : null,
            'title' => $data['title'],
            'status' => 'sent',
            'category' => $data['category'] ?? null,
            'due_on' => $data['due_on'] ?? null,
            'notes' => $data['notes'] ?? null,
            'shared_at' => now(),
        ]);

        foreach (array_values($data['items']) as $index => $name) {
            if (! is_string($name) || trim($name) === '') {
                continue;
            }

            $record->items()->create([
                'name' => trim($name),
                'required' => true,
                'received' => false,
                'sort' => $index,
            ]);
        }

        ActivityLogger::log((int) $record->customer_id, 'customer', 'Document request '.$record->code.' opened.', $record);
        $this->toast('Document request opened.');

        return back();
    }

    public function update(Request $request, DocumentRequest $documentRequest): RedirectResponse
    {
        $this->authorizeModule('customers', true);
        $data = $request->validate([
            'status' => ['required', Catalog::in('document_statuses')],
        ]);
        $documentRequest->update($data);
        $this->toast('Request updated.');

        return back();
    }

    public function updateItem(Request $request, DocumentRequestItem $documentRequestItem): RedirectResponse
    {
        $this->authorizeModule('customers', true);
        $data = $request->validate(['received' => ['required', 'boolean']]);
        $documentRequestItem->update(['received' => $data['received']]);
        $requestModel = $documentRequestItem->request()->first();

        if ($requestModel instanceof DocumentRequest) {
            $total = $requestModel->items()->count();
            $received = $requestModel->items()->where('received', true)->count();
            $requestModel->update([
                'status' => $received === 0 ? 'sent' : ($received >= $total ? 'complete' : 'partial'),
            ]);
            ActivityLogger::log(
                (int) $requestModel->customer_id,
                'documents',
                $documentRequestItem->received
                    ? 'Customer provided '.$documentRequestItem->name.' on '.$requestModel->code.'.'
                    : $documentRequestItem->name.' is still outstanding on '.$requestModel->code.'.',
                $requestModel,
            );
        }

        $this->toast($documentRequestItem->received ? 'Document received.' : 'Document marked outstanding.');

        return back();
    }
}
