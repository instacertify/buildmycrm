<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\SeoEntry;
use App\Support\Catalog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SeoController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $user = $this->authorizeModule('seo');
        $ownOnly = $user->role === 'seo';

        $entries = SeoEntry::query()
            ->with('user:id,name,role')
            ->when($ownOnly, fn ($query) => $query->where('user_id', $user->id))
            ->orderByDesc('worked_on')
            ->orderByDesc('id')
            ->get();

        return Inertia::render('seo/index', [
            'entries' => $entries,
            'ownOnly' => $ownOnly,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $this->authorizeModule('seo', true);
        $data = $this->validated($request);
        $data['user_id'] = $user->id;
        SeoEntry::query()->create($data);
        $this->toast('SEO work saved.');

        return back();
    }

    public function update(Request $request, SeoEntry $seoEntry): RedirectResponse
    {
        $user = $this->authorizeModule('seo', true);

        if ($user->role === 'seo' && $seoEntry->user_id !== $user->id) {
            abort(403);
        }

        $seoEntry->update($this->validated($request));
        $this->toast('SEO work updated.');

        return back();
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'kind' => ['required', 'in:post,task'],
            'title' => ['required', 'string', 'max:180'],
            'channel' => ['nullable', 'string', 'max:80'],
            'url' => ['nullable', 'url', 'max:240'],
            'status' => ['required', Catalog::in('seo_statuses')],
            'worked_on' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
    }
}
