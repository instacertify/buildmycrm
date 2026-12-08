<?php

namespace App\Http\Controllers;

use App\Models\TestOrder;
use App\Support\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TestRequestShareController extends Controller
{
    public function show(string $token): Response
    {
        $order = $this->order($token);
        $order->loadMissing(['customer:id,brand_name', 'standard:id,code,title', 'lab:id,name,city']);

        return Inertia::render('testing/public', [
            'order' => [
                'code' => $order->code,
                'customer' => $order->customer?->brand_name,
                'standard' => $order->standard?->code,
                'standard_title' => $order->standard?->title,
                'laboratory' => $order->lab?->name,
                'received' => $order->product_received_at !== null,
                'product' => $order->product ?? [],
            ],
        ]);
    }

    public function store(Request $request, string $token): RedirectResponse
    {
        $order = $this->order($token);
        $data = $request->validate([
            'product_name' => ['required', 'string', 'max:180'],
            'model' => ['nullable', 'string', 'max:120'],
            'brand' => ['nullable', 'string', 'max:120'],
            'manufacturer' => ['nullable', 'string', 'max:180'],
            'origin' => ['nullable', 'string', 'max:80'],
            'rating' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:2000'],
        ]);

        $order->forceFill([
            'product' => $data,
            'product_received_at' => now(),
        ])->save();

        ActivityLogger::log(
            (int) $order->customer_id,
            'testing',
            'Customer sent product details for '.$order->code.' ('.$data['product_name'].').',
            $order,
        );

        return back();
    }

    private function order(string $token): TestOrder
    {
        return TestOrder::query()->where('share_token', $token)->firstOrFail();
    }
}
