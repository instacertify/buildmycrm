<?php

namespace App\Http\Controllers;

use App\Models\Quotation;
use App\Models\QuotationItem;
use App\Support\ActivityLogger;
use App\Support\AmountInWords;
use App\Support\IndianGst;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Inertia\Inertia;
use Inertia\Response;

class QuotationShareController extends Controller
{
    public function show(string $token): Response
    {
        $quotation = $this->quotation($token);
        $quotation->load(['customer', 'items.standard:id,code', 'items.lab:id,name', 'owner:id,name']);

        return Inertia::render('quotations/public', [
            'token' => $token,
            'quotation' => [
                'number' => $quotation->number,
                'status' => $quotation->status,
                'issue_date' => $quotation->issue_date->toDateString(),
                'valid_until' => $quotation->valid_until->toDateString(),
                'subject' => $quotation->subject,
                'service_name' => $quotation->service_name,
                'certification_type' => $quotation->certification_type,
                'services' => array_map(
                    fn (array $service): string => $service['name'],
                    $quotation->quoted_services ?? [],
                ),
                'timeline' => $quotation->timeline,
                'sections' => $quotation->sections ?? [],
                'notes' => $quotation->notes,
                'terms' => $quotation->terms,
                'decision_note' => $quotation->decision_note,
                'currency' => $quotation->currency,
                'exchange_rate' => $quotation->exchange_rate,
                'customer' => $quotation->customer === null ? null : [
                    'legal_name' => $quotation->customer->legal_name,
                    'brand_name' => $quotation->customer->brand_name,
                    'address_line' => $quotation->customer->address_line,
                    'city' => $quotation->customer->city,
                    'state' => $quotation->customer->state,
                    'pin' => $quotation->customer->pin,
                    'gstin' => $quotation->customer->gstin,
                ],
                'prepared_by' => $quotation->owner?->name,
                'lines' => $quotation->items->map(fn (QuotationItem $item): array => [
                    'description' => $item->description,
                    'destination' => $item->destination,
                    'category' => $item->category,
                    'standard' => $item->standard?->code,
                    'lab' => $item->lab?->name,
                    'qty' => (float) $item->qty,
                    'unit_price' => (float) $item->unit_price,
                    'tat_days' => $item->tat_days,
                ])->all(),
            ],
        ]);
    }

    public function decide(Request $request, string $token): RedirectResponse
    {
        $quotation = $this->quotation($token);
        $data = $request->validate([
            'decision' => ['required', 'in:accepted,declined,revision'],
            'note' => ['nullable', 'string', 'max:1000', 'required_if:decision,revision'],
        ]);

        if (! in_array($quotation->status, ['sent', 'draft'], true)) {
            return back();
        }

        $quotation->forceFill([
            'status' => $data['decision'],
            'decided_at' => now(),
            'decision_note' => $data['note'] ?? null,
        ])->save();

        $word = match ($quotation->status) {
            'accepted' => 'accepted',
            'revision' => 'asked to revise',
            default => 'disapproved',
        };
        $detail = is_string($data['note'] ?? null) && $data['note'] !== '' ? ' '.$data['note'] : '';
        ActivityLogger::log((int) $quotation->customer_id, 'finance', 'Customer '.$word.' quotation '.$quotation->number.'.'.$detail, $quotation);

        return back();
    }

    public function pdf(string $token): HttpResponse
    {
        $quotation = $this->quotation($token);
        $quotation->loadMissing(['customer', 'items.standard', 'items.lab', 'owner']);

        return Pdf::loadView('pdf.quotation', [
            'quotation' => $quotation,
            'firm' => config('meridian.firm'),
            'words' => AmountInWords::rupees((float) $quotation->total),
            'state_tax' => IndianGst::stateTaxLabel($quotation->gst_code),
        ])->setPaper('a4')->stream($quotation->number.'.pdf');
    }

    private function quotation(string $token): Quotation
    {
        return Quotation::query()->where('share_token', $token)->firstOrFail();
    }
}
