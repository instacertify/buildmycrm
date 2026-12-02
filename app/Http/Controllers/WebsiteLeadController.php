<?php

namespace App\Http\Controllers;

use App\Models\Lead;
use App\Support\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WebsiteLeadController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $token = config('services.website_lead.token');

        if (! is_string($token) || $token === '') {
            return response()->json(['message' => 'Website lead intake is not configured.'], 503);
        }

        if (! hash_equals($token, (string) $request->header('X-Meridian-Token', ''))) {
            return response()->json(['message' => 'Unauthorized.'], 401);
        }

        $data = $request->validate([
            'company' => ['nullable', 'string', 'max:160'],
            'name' => ['nullable', 'string', 'max:160'],
            'email' => ['nullable', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:40'],
            'whatsapp' => ['nullable', 'string', 'max:40'],
            'city' => ['nullable', 'string', 'max:80'],
            'message' => ['nullable', 'string', 'max:2000'],
            'project_type' => ['nullable', 'string', 'max:80'],
            'request_category' => ['nullable', 'string', 'max:80'],
            'website_lead_id' => ['nullable', 'string', 'max:80'],
            'estimated_value' => ['nullable', 'numeric', 'min:0'],
        ]);

        $websiteId = $data['website_lead_id'] ?? null;
        $payload = [
            'company' => $data['company'] ?? 'Website enquiry',
            'contact_name' => $data['name'] ?? ($data['company'] ?? 'Website visitor'),
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'whatsapp' => $data['whatsapp'] ?? null,
            'city' => $data['city'] ?? null,
            'source' => 'website',
            'source_detail' => 'Website',
            'stage' => 'new',
            'pipeline_stage' => 'Lead',
            'estimated_value' => $data['estimated_value'] ?? 0,
            'product_interest' => $data['project_type'] ?? null,
            'project_type' => $data['project_type'] ?? null,
            'request_category' => $data['request_category'] ?? null,
            'notes' => $data['message'] ?? null,
            'website_lead_id' => $websiteId,
        ];

        if (is_string($websiteId) && $websiteId !== '') {
            $lead = Lead::query()->updateOrCreate(['website_lead_id' => $websiteId], $payload);
        } else {
            $lead = Lead::query()->create($payload);
        }

        ActivityLogger::log(null, 'lead', 'Website lead '.$lead->company.' received.', $lead);

        return response()->json([
            'id' => $lead->id,
            'stage' => $lead->stage,
            'website_lead_id' => $lead->website_lead_id,
        ]);
    }
}
