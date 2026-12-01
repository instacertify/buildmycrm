<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\KnowledgeArticle;
use App\Support\Catalog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class KnowledgeController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $this->authorizeModule('knowledge');

        return Inertia::render('knowledge/index', [
            'articles' => KnowledgeArticle::query()->with('author:id,name')->orderByDesc('pinned')->orderBy('title')->get(),
        ]);
    }

    public function show(KnowledgeArticle $article): Response
    {
        $this->authorizeModule('knowledge');
        $article->load('author:id,name,title');

        return Inertia::render('knowledge/show', [
            'article' => $article,
            'related' => KnowledgeArticle::query()
                ->where('category', $article->category)
                ->whereKeyNot($article->id)
                ->orderBy('title')
                ->get(['id', 'title', 'slug', 'summary']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $this->authorizeModule('knowledge', true);
        $data = $this->validated($request);
        $data['slug'] = $this->uniqueSlug($data['title']);
        $data['author_id'] = $user->id;
        $article = KnowledgeArticle::query()->create($data);
        $this->toast('Page published.');

        return redirect()->route('knowledge.show', $article);
    }

    public function update(Request $request, KnowledgeArticle $article): RedirectResponse
    {
        $this->authorizeModule('knowledge', true);
        $data = $this->validated($request);

        if ($data['title'] !== $article->title) {
            $data['slug'] = $this->uniqueSlug($data['title'], $article->id);
        }

        $article->update($data);
        $this->toast('Page updated.');

        return redirect()->route('knowledge.show', $article);
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'category' => ['required', 'in:'.implode(',', Catalog::knowledgeCategories())],
            'summary' => ['required', 'string', 'max:240'],
            'body' => ['required', 'string'],
            'pinned' => ['nullable', 'boolean'],
        ]);
    }

    private function uniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $base = Str::slug($title);
        $slug = $base !== '' ? $base : 'page';
        $suffix = 2;

        while (KnowledgeArticle::query()
            ->when($ignoreId, fn ($query) => $query->where('id', '!=', $ignoreId))
            ->where('slug', $slug)
            ->exists()) {
            $slug = $base.'-'.$suffix;
            $suffix++;
        }

        return $slug;
    }
}
