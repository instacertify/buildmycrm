<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\QuotationTemplate;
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
                ->where('active', true)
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
                    'cost_count' => count($template->cost_lines),
                    'test_count' => count($template->test_lines),
                ]),
        ]);
    }

    public function show(QuotationTemplate $template): Response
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
                'sections' => $sections,
                'cost_lines' => $template->cost_lines,
                'test_lines' => $template->test_lines,
            ],
        ]);
    }

    private function plain(string $html): ?string
    {
        $text = preg_replace('/<\s*br\s*\/?>/i', "\n", $html) ?? $html;
        $text = preg_replace('/<\/p>/i', "\n\n", $text) ?? $text;
        $text = preg_replace('/<li[^>]*>/i', "\n- ", $text) ?? $text;
        $text = html_entity_decode(strip_tags($text), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $text = trim(preg_replace("/\n{3,}/", "\n\n", $text) ?? $text);

        return $text === '' ? null : $text;
    }
}
