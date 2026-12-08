<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Support\Catalog;
use App\Support\WeeklyRates;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user(),
            ],
            'abilities' => $request->user() instanceof User ? $request->user()->abilityList() : (object) [],
            'firm' => config('meridian.firm'),
            'exchange' => app(WeeklyRates::class)->snapshot(),
            'catalog' => [
                'lead_stages' => Catalog::map('lead_stages'),
                'lead_sources' => Catalog::map('lead_sources'),
                'customer_statuses' => Catalog::map('customer_statuses'),
                'project_statuses' => Catalog::map('project_statuses'),
                'task_statuses' => Catalog::map('task_statuses'),
                'priorities' => Catalog::map('priorities'),
                'health' => Catalog::map('health'),
                'test_statuses' => Catalog::map('test_statuses'),
                'sample_conditions' => Catalog::map('sample_conditions'),
                'sample_statuses' => Catalog::map('sample_statuses'),
                'document_statuses' => Catalog::map('document_statuses'),
                'quote_statuses' => Catalog::map('quote_statuses'),
                'invoice_statuses' => Catalog::map('invoice_statuses'),
                'payment_methods' => Catalog::map('payment_methods'),
                'cert_schemes' => Catalog::certSchemes(),
                'service_documents' => Catalog::serviceDocuments(),
                'knowledge_categories' => Catalog::knowledgeCategories(),
                'roles' => Catalog::map('roles'),
                'seo_statuses' => Catalog::map('seo_statuses'),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
