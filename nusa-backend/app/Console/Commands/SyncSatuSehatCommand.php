<?php

namespace App\Console\Commands;

use App\Services\SatuSehatService;
use Illuminate\Console\Command;

class SyncSatuSehatCommand extends Command
{
    protected $signature = 'satusehat:sync';

    protected $description = 'Pull newly inputted or updated Observations from SATUSEHAT HL7 FHIR';

    public function handle(SatuSehatService $satuSehat): int
    {
        $result = $satuSehat->pullRecentObservations();
        $this->info("SATUSEHAT sync complete ({$result['mode']}). Fetched: {$result['fetched_count']}");

        return self::SUCCESS;
    }
}
