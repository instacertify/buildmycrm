<?php

namespace App\Http\Controllers;

use App\Models\Certification;
use App\Models\DocumentRequest;
use App\Models\DocumentRequestItem;
use App\Models\Project;
use App\Models\TestOrder;
use App\Support\CustomerDocuments;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DocumentShareController extends Controller
{
    public function show(string $token): Response
    {
        $record = $this->sheet($token);
        $certification = $record->certification;
        $test = $record->testOrder;
        $project = $record->project;
        $work = null;

        if ($certification instanceof Certification) {
            $work = $certification->product;
        } elseif ($test instanceof TestOrder) {
            $work = $test->code;
        } elseif ($project instanceof Project) {
            $work = $project->name;
        }

        return Inertia::render('documents/public', [
            'sheet' => [
                'code' => $record->code,
                'title' => $record->title,
                'customer' => $record->customer?->brand_name,
                'work' => $work,
                'items' => $record->items->map(fn (DocumentRequestItem $item): array => [
                    'id' => $item->id,
                    'name' => $item->name,
                    'received' => $item->received,
                    'file_name' => $item->file_name,
                ])->values()->all(),
            ],
        ]);
    }

    public function store(Request $request, string $token): RedirectResponse
    {
        $record = $this->sheet($token);
        $data = $request->validate([
            'item_id' => ['required', 'integer'],
            'file' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
        ]);
        $item = $record->items->firstWhere('id', (int) $data['item_id']);

        if (! $item instanceof DocumentRequestItem) {
            return back()->withErrors(['item_id' => 'That document is not on this sheet.']);
        }

        $upload = $request->file('file');
        abort_unless($upload !== null, 422);
        CustomerDocuments::storeUpload($item, $upload);

        return back();
    }

    private function sheet(string $token): DocumentRequest
    {
        return DocumentRequest::query()
            ->where('share_token', $token)
            ->with([
                'customer:id,brand_name',
                'project:id,name',
                'certification:id,product',
                'testOrder:id,code',
                'items',
            ])
            ->firstOrFail();
    }
}
