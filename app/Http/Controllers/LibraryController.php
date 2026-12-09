<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\QuotationTemplate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class LibraryController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $this->authorizeModule('finance');

        return Inertia::render('library/index', [
            'templates' => QuotationTemplate::query()
                ->orderByDesc('active')
                ->orderBy('kind')
                ->orderBy('name')
                ->get()
                ->map(fn (QuotationTemplate $template): array => [
                    'id' => $template->id,
                    'name' => $template->name,
                    'kind' => $template->kind,
                    'family' => $template->family,
                    'standard' => $template->standard,
                    'timeline' => $template->timeline,
                    'active' => $template->active,
                    'cost_count' => count($template->cost_lines),
                    'test_count' => count($template->test_lines),
                ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorizeModule('finance', true);
        $data = $request->validate([
            'name' => ['nullable', 'string', 'max:180'],
            'kind' => ['nullable', 'in:consulting,testing,renewal,other'],
            'for_quote' => ['nullable', 'boolean'],
        ]);
        $name = trim((string) ($data['name'] ?? ''));

        if ($name === '') {
            $name = 'New format';
        }

        $kind = $data['kind'] ?? 'consulting';
        $existing = $this->named($name);

        if ($existing instanceof QuotationTemplate) {
            $this->toast($existing->name.' is already in the library.');

            if ($request->boolean('for_quote')) {
                return back();
            }

            return redirect()->route('library.show', ['template' => $existing, 'edit' => 1]);
        }

        $template = QuotationTemplate::query()->create([
            'name' => $name,
            'kind' => $kind,
            'service_name' => $name,
            'validity_days' => 30,
            'active' => true,
            'customized' => true,
            'sections' => [],
            'cost_lines' => [],
            'test_lines' => [],
        ]);

        if ($request->boolean('for_quote')) {
            $this->toast($name.' was added to the library.');

            return back();
        }

        $this->toast('Format opened. Add the lines and the wording.');

        return redirect()->route('library.show', ['template' => $template, 'edit' => 1]);
    }

    private function named(string $name): ?QuotationTemplate
    {
        foreach (QuotationTemplate::query()->get(['id', 'name']) as $template) {
            if (strcasecmp($template->name, $name) === 0) {
                return $template;
            }
        }

        return null;
    }

    public function show(Request $request, QuotationTemplate $template): Response
    {
        $this->authorizeModule('finance');
        $sections = [];

        foreach ($template->sections as $key => $html) {
            $plain = $this->plain($html);

            if ($plain !== null) {
                $sections[] = ['key' => $key, 'body' => $plain];
            }
        }

        return Inertia::render('library/show', [
            'editing' => $request->boolean('edit'),
            'template' => [
                'id' => $template->id,
                'name' => $template->name,
                'kind' => $template->kind,
                'family' => $template->family,
                'service_name' => $template->service_name,
                'certification_type' => $template->certification_type,
                'standard' => $template->standard,
                'timeline' => $template->timeline,
                'validity_days' => $template->validity_days,
                'active' => $template->active,
                'sections' => $sections,
                'cost_lines' => $this->presentCosts($template->cost_lines),
                'test_lines' => $this->presentTests($template->test_lines),
            ],
        ]);
    }

    public function update(Request $request, QuotationTemplate $template): RedirectResponse
    {
        $this->authorizeModule('finance', true);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:180'],
            'kind' => ['required', 'in:consulting,testing,renewal,other'],
            'family' => ['nullable', 'string', 'max:180'],
            'service_name' => ['nullable', 'string', 'max:180'],
            'certification_type' => ['nullable', 'string', 'max:120'],
            'standard' => ['nullable', 'string', 'max:180'],
            'timeline' => ['nullable', 'string', 'max:120'],
            'validity_days' => ['nullable', 'integer', 'min:0', 'max:3650'],
            'active' => ['required', 'boolean'],
            'sections' => ['present', 'array'],
            'sections.*.key' => ['nullable', 'string', 'max:80'],
            'sections.*.body' => ['nullable', 'string'],
            'cost_lines' => ['present', 'array'],
            'cost_lines.*.particulars' => ['nullable', 'string', 'max:240'],
            'cost_lines.*.description' => ['nullable', 'string', 'max:400'],
            'cost_lines.*.qty' => ['nullable', 'numeric', 'min:0'],
            'cost_lines.*.unit_price' => ['nullable', 'numeric', 'min:0'],
            'cost_lines.*.destination' => ['nullable', 'string', 'max:160'],
            'test_lines' => ['present', 'array'],
            'test_lines.*.test_name' => ['nullable', 'string', 'max:180'],
            'test_lines.*.standard' => ['nullable', 'string', 'max:180'],
            'test_lines.*.description' => ['nullable', 'string', 'max:400'],
            'test_lines.*.laboratory' => ['nullable', 'string', 'max:160'],
            'test_lines.*.samples' => ['nullable', 'numeric', 'min:0'],
            'test_lines.*.unit_price' => ['nullable', 'numeric', 'min:0'],
            'test_lines.*.sample_requirement' => ['nullable', 'string', 'max:400'],
        ]);

        $template->update([
            'name' => $data['name'],
            'kind' => $data['kind'],
            'family' => $this->blank($data['family'] ?? null),
            'service_name' => $this->blank($data['service_name'] ?? null),
            'certification_type' => $this->blank($data['certification_type'] ?? null),
            'standard' => $this->blank($data['standard'] ?? null),
            'timeline' => $this->blank($data['timeline'] ?? null),
            'validity_days' => $data['validity_days'] ?? null,
            'active' => $request->boolean('active'),
            'customized' => true,
            'sections' => $this->sections($data['sections']),
            'cost_lines' => $this->costLines($data['cost_lines']),
            'test_lines' => $this->testLines($data['test_lines']),
        ]);
        $this->toast('Format saved.');

        return redirect()->route('library.show', $template);
    }

    private function plain(string $html): ?string
    {
        $text = preg_replace('/<\s*br\s*\/?>/i', "\n", $html) ?? $html;
        $text = preg_replace('/<\/p>/i', "\n\n", $text) ?? $text;
        $text = preg_replace('/<\/li>/i', "\n", $text) ?? $text;
        $text = preg_replace('/<li[^>]*>/i', '- ', $text) ?? $text;
        $text = html_entity_decode(strip_tags($text), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $text = trim(preg_replace("/[ \t]+\n/", "\n", $text) ?? $text);
        $text = trim(preg_replace("/\n{3,}/", "\n\n", $text) ?? $text);

        return $text === '' ? null : $text;
    }

    /**
     * @param  list<array<string, mixed>>  $lines
     * @return list<array<string, mixed>>
     */
    private function presentCosts(array $lines): array
    {
        $rows = [];

        foreach ($lines as $line) {
            $rows[] = [
                'particulars' => $this->text($line, 'particulars') ?? $this->text($line, 'description') ?? '',
                'description' => $this->text($line, 'description'),
                'qty' => $this->number($line, 'qty', 1),
                'unit_price' => $this->number($line, 'unit_price', 0),
                'destination' => $this->text($line, 'destination'),
            ];
        }

        return $rows;
    }

    /**
     * @param  list<array<string, mixed>>  $lines
     * @return list<array<string, mixed>>
     */
    private function presentTests(array $lines): array
    {
        $rows = [];

        foreach ($lines as $line) {
            $rows[] = [
                'test_name' => $this->text($line, 'test_name'),
                'standard' => $this->text($line, 'standard'),
                'description' => $this->text($line, 'description'),
                'laboratory' => $this->text($line, 'laboratory'),
                'samples' => $this->number($line, 'samples', 1),
                'unit_price' => $this->number($line, 'unit_price', 0),
                'sample_requirement' => $this->text($line, 'sample_requirement'),
            ];
        }

        return $rows;
    }

    /**
     * @param  array<int, mixed>  $rows
     * @return array<string, string>
     */
    private function sections(array $rows): array
    {
        $sections = [];

        foreach ($rows as $row) {
            if (! is_array($row)) {
                continue;
            }

            $key = $this->text($row, 'key');
            $body = $this->text($row, 'body');

            if ($key === null || $body === null) {
                continue;
            }

            $slug = Str::slug($key, '_');

            if ($slug !== '') {
                $sections[$slug] = $body;
            }
        }

        return $sections;
    }

    /**
     * @param  array<int, mixed>  $rows
     * @return list<array<string, mixed>>
     */
    private function costLines(array $rows): array
    {
        $lines = [];

        foreach ($rows as $row) {
            if (! is_array($row)) {
                continue;
            }

            $particulars = $this->text($row, 'particulars');

            if ($particulars === null) {
                continue;
            }

            $lines[] = [
                'particulars' => $particulars,
                'description' => $this->text($row, 'description'),
                'qty' => $this->number($row, 'qty', 1),
                'unit_price' => $this->number($row, 'unit_price', 0),
                'destination' => $this->text($row, 'destination'),
                'exclude' => false,
                'total' => 0,
            ];
        }

        return $lines;
    }

    /**
     * @param  array<int, mixed>  $rows
     * @return list<array<string, mixed>>
     */
    private function testLines(array $rows): array
    {
        $lines = [];

        foreach ($rows as $row) {
            if (! is_array($row)) {
                continue;
            }

            $name = $this->text($row, 'test_name');
            $standard = $this->text($row, 'standard');
            $description = $this->text($row, 'description');

            if ($name === null && $standard === null && $description === null) {
                continue;
            }

            $lines[] = [
                'test_name' => $name,
                'standard' => $standard,
                'description' => $description,
                'laboratory' => $this->text($row, 'laboratory'),
                'samples' => $this->number($row, 'samples', 1),
                'unit_price' => $this->number($row, 'unit_price', 0),
                'sample_requirement' => $this->text($row, 'sample_requirement'),
            ];
        }

        return $lines;
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function text(array $row, string $key): ?string
    {
        $value = $row[$key] ?? null;

        if (! is_string($value)) {
            return null;
        }

        $value = trim($value);

        return $value === '' ? null : $value;
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function number(array $row, string $key, float $fallback): float
    {
        $value = $row[$key] ?? null;

        return is_numeric($value) ? (float) $value : $fallback;
    }

    private function blank(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $value = trim($value);

        return $value === '' ? null : $value;
    }
}
