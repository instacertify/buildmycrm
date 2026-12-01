<?php

use App\Http\Controllers\WebsiteLeadController;
use Illuminate\Support\Facades\Route;

Route::post('website/leads', [WebsiteLeadController::class, 'store'])
    ->middleware('throttle:30,1')
    ->name('website.leads.store');
