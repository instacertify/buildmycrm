<?php

namespace App\Console\Commands;

use App\Services\RenewalLeads;
use Illuminate\Console\Command;

class OpenRenewalLeads extends Command
{
    protected $signature = 'meridian:renewal-leads';

    protected $description = 'Open a lead a month before a delivered project is due for renewal';

    public function handle(RenewalLeads $renewals): int
    {
        $opened = $renewals->openDue();
        $this->info($opened === 1 ? 'Opened 1 renewal lead.' : 'Opened '.$opened.' renewal leads.');

        return self::SUCCESS;
    }
}
