<?php

namespace App\Support;

use App\Models\Certification;
use App\Models\DocumentRequest;
use Illuminate\Support\Str;

class ServiceDocuments
{
    public static function openFor(Certification $certification): DocumentRequest
    {
        $existing = DocumentRequest::query()->where('certification_id', $certification->id)->first();

        if ($existing instanceof DocumentRequest) {
            return $existing;
        }

        $service = trim($certification->scheme.' '.($certification->subtype ?? ''));
        $record = DocumentRequest::query()->create([
            'code' => Sequences::next('DR', DocumentRequest::class, 'code'),
            'share_token' => Str::random(48),
            'customer_id' => $certification->customer_id,
            'project_id' => $certification->project_id,
            'certification_id' => $certification->id,
            'title' => $service.' documents · '.$certification->product,
            'status' => 'sent',
            'category' => $service,
            'shared_at' => now(),
            'notes' => 'This list belongs to '.$certification->code.' and stays on the customer.',
        ]);

        foreach (Catalog::documentsFor($certification->scheme, $certification->subtype) as $index => $name) {
            $record->items()->create([
                'name' => $name,
                'required' => true,
                'received' => false,
                'sort' => $index,
            ]);
        }

        ActivityLogger::log(
            (int) $certification->customer_id,
            'customer',
            'Document request '.$record->code.' opened on the customer for '.$service.'.',
            $record,
        );

        return $record;
    }
}
