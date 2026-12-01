<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('meridian:dispatch-reminders')->dailyAt('08:15');
Schedule::command('meridian:renewal-leads')->dailyAt('08:20');
