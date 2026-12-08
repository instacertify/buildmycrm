<?php

namespace App\Http\Controllers;

use App\Models\Sample;
use App\Models\SampleMovement;
use App\Models\User;
use App\Support\ActivityLogger;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SampleScanController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('samples/scan', [
            'sample' => null,
            'choices' => [],
            'missing' => null,
        ]);
    }

    public function show(Request $request, string $code): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        $matches = Sample::query()
            ->with([
                'customer:id,brand_name',
                'lab:id,name',
                'testOrder:id,code,standard_id',
                'testOrder.standard:id,code',
                'movements' => fn ($query) => $query->with('user:id,name')->latest()->limit(8),
            ])
            ->where(function ($query) use ($code): void {
                $query->where('code', $code)->orWhere('trf_number', $code);
            })
            ->orderByDesc('id')
            ->get();

        if ($matches->isEmpty()) {
            return Inertia::render('samples/scan', [
                'sample' => null,
                'choices' => [],
                'missing' => $code,
            ]);
        }

        $exact = $matches->firstWhere('code', $code);

        if (! $exact instanceof Sample && $matches->count() > 1) {
            return Inertia::render('samples/scan', [
                'sample' => null,
                'missing' => null,
                'choices' => $matches->map(fn (Sample $sample): array => [
                    'code' => $sample->code,
                    'description' => $sample->description,
                    'customer' => $sample->customer->brand_name,
                ])->values()->all(),
            ]);
        }

        $sample = $exact instanceof Sample ? $exact : $matches->first();
        $this->record($sample, $user);
        $sample->load(['movements' => fn ($query) => $query->with('user:id,name')->latest()->limit(8)]);

        return Inertia::render('samples/scan', [
            'missing' => null,
            'choices' => [],
            'sample' => [
                'code' => $sample->code,
                'trf' => $sample->trf_number,
                'description' => $sample->description,
                'status' => $sample->status,
                'condition' => $sample->condition,
                'customer' => $sample->customer->brand_name,
                'standard' => $sample->testOrder?->standard?->code,
                'lab' => $sample->lab?->name,
                'test' => $sample->testOrder?->code,
                'scanner' => $user->name,
                'scans' => $sample->movements->map(function (SampleMovement $movement): array {
                    return [
                        'id' => $movement->id,
                        'name' => $movement->user->name,
                        'note' => $movement->note,
                        'at' => $movement->created_at?->timezone('Asia/Kolkata')->format('d M Y, H:i'),
                    ];
                })->values()->all(),
            ],
        ]);
    }

    private function record(Sample $sample, User $user): void
    {
        $recent = $sample->movements()
            ->where('user_id', $user->id)
            ->where('note', 'like', 'QR scanned%')
            ->where('created_at', '>=', now()->subSeconds(20))
            ->exists();

        if ($recent) {
            return;
        }

        $sample->movements()->create([
            'user_id' => $user->id,
            'status' => $sample->status,
            'note' => 'QR scanned. Sample authenticated by '.$user->name.'.',
        ]);
        ActivityLogger::log(
            (int) $sample->customer_id,
            'testing',
            $user->name.' scanned '.$sample->code.' and confirmed it is on the Instacertify record.',
            $sample,
        );
    }
}
