<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Lab;
use App\Models\LabPrice;
use App\Models\Standard;
use App\Support\PriceBook;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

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
            'standards' => Standard::query()->orderBy('code')->get(),
            'offers' => PriceBook::offers(),
        ]);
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
}
