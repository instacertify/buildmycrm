<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Customer;
use App\Models\DocumentRequest;
use App\Models\DocumentRequestItem;
use App\Models\Project;
use App\Support\ActivityLogger;
use App\Support\Catalog;
use App\Support\Sequences;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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
                ->with(['customer:id,brand_name', 'project:id,code', 'items'])
                ->latest()
                ->get(),
            'customers' => Customer::query()->orderBy('brand_name')->get(['id', 'brand_name']),
            'projects' => Project::query()->orderBy('code')->get(['id', 'code', 'name', 'customer_id']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorizeModule('customers', true);
        $data = $request->validate([
            'customer_id' => ['required', 'exists:customers,id'],
            'project_id' => ['nullable', 'exists:projects,id'],
            'title' => ['required', 'string', 'max:180'],
            'category' => ['nullable', 'string', 'max:80'],
            'due_on' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*' => ['required', 'string', 'max:180'],
        ]);

        $record = DocumentRequest::query()->create([
            'code' => Sequences::next('DR', DocumentRequest::class, 'code'),
            'customer_id' => $data['customer_id'],
            'project_id' => $data['project_id'] ?? null,
            'title' => $data['title'],
            'status' => 'draft',
            'category' => $data['category'] ?? null,
            'due_on' => $data['due_on'] ?? null,
            'notes' => $data['notes'] ?? null,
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
        $requestModel = $documentRequestItem->request;

        if ($requestModel instanceof DocumentRequest) {
            $total = $requestModel->items()->count();
            $received = $requestModel->items()->where('received', true)->count();
            $requestModel->update([
                'status' => $received === 0 ? 'sent' : ($received >= $total ? 'complete' : 'partial'),
            ]);
        }

        $this->toast($documentRequestItem->received ? 'Document received.' : 'Document marked outstanding.');

        return back();
    }
}
