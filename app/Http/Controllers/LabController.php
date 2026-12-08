<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Lab;
use App\Models\LabPrice;
use App\Models\Standard;
use App\Models\User;
use App\Support\PriceBook;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class LabController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $this->authorizeModule('labs');

        return Inertia::render('labs/index', [
            'labs' => Lab::query()
                ->withCount(['prices', 'testOrders as open_tests_count' => fn ($query) => $query->whereNotIn('status', ['closed'])])
                ->orderBy('name')
                ->get(),
            'standards' => Standard::query()->orderBy('family')->orderBy('code')->get()->map(fn (Standard $standard): array => [
                'id' => $standard->id,
                'code' => $standard->code,
                'title' => $standard->title,
                'family' => $standard->family,
                'scheme' => $standard->scheme,
                'summary' => $standard->summary,
                'has_file' => is_string($standard->file_path) && $standard->file_path !== '',
            ]),
            'offers' => PriceBook::offers(),
        ]);
    }

    public function download(Standard $standard): HttpResponse
    {
        $this->authorizeLibrary();
        $name = Str::slug($standard->code).'.pdf';

        if (is_string($standard->file_path) && $standard->file_path !== '' && Storage::disk('local')->exists($standard->file_path)) {
            return Storage::disk('local')->download($standard->file_path, $name);
        }

        $standard->load(['prices.lab:id,name,city']);

        return Pdf::loadView('pdf.standard', [
            'standard' => $standard,
            'firm' => config('meridian.firm'),
        ])->setPaper('a4')->download($name);
    }

    public function storeFile(Request $request, Standard $standard): RedirectResponse
    {
        $this->authorizeModule('labs', true);
        $request->validate([
            'file' => ['required', 'file', 'mimes:pdf', 'max:8192'],
        ]);
        $uploaded = $request->file('file');
        abort_unless($uploaded instanceof UploadedFile, 422);

        if (is_string($standard->file_path) && $standard->file_path !== '') {
            Storage::disk('local')->delete($standard->file_path);
        }

        $path = $uploaded->storeAs('standards', $standard->id.'-'.Str::slug($standard->code).'.pdf', 'local');
        abort_unless(is_string($path) && $path !== '', 500);
        $standard->forceFill(['file_path' => $path])->save();
        $this->toast($standard->code.' is ready to download.');

        return back();
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorizeModule('labs', true);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'code' => ['required', 'string', 'max:20', 'unique:labs,code'],
            'city' => ['required', 'string', 'max:80'],
            'nabl_number' => ['nullable', 'string', 'max:40'],
            'scope_summary' => ['nullable', 'string', 'max:240'],
            'contact_name' => ['nullable', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:40'],
        ]);
        $data['active'] = true;
        Lab::query()->create($data);
        $this->toast('Laboratory added.');

        return back();
    }

    public function storePrice(Request $request): RedirectResponse
    {
        $this->authorizeModule('labs', true);
        $data = $request->validate([
            'lab_id' => ['required', 'exists:labs,id'],
            'standard_id' => ['required', 'exists:standards,id'],
            'price' => ['required', 'numeric', 'min:0'],
            'tat_days' => ['required', 'integer', 'min:1', 'max:120'],
            'sample_note' => ['nullable', 'string', 'max:160'],
            'accredited' => ['nullable', 'boolean'],
        ]);

        LabPrice::query()->updateOrCreate(
            ['lab_id' => $data['lab_id'], 'standard_id' => $data['standard_id']],
            [
                'price' => $data['price'],
                'tat_days' => $data['tat_days'],
                'sample_note' => $data['sample_note'] ?? null,
                'accredited' => (bool) ($data['accredited'] ?? true),
            ],
        );
        PriceBook::forget();
        $this->toast('Price book updated.');

        return back();
    }

    private function authorizeLibrary(): void
    {
        $user = auth()->user();

        abort_unless(
            $user instanceof User && ($user->canModule('labs') || $user->canModule('testing')),
            403,
        );
    }
}
