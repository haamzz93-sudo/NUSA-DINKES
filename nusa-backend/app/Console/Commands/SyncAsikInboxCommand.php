<?php

namespace App\Console\Commands;

use App\Services\AsikImportService;
use Illuminate\Console\Command;

class SyncAsikInboxCommand extends Command
{
    protected $signature = 'nusa:sync-asik';
    protected $description = 'Scan storage/app/asik_inbox for new SehatIndonesiaku (ASIK) .xlsx exports and update village stats automatically';

    public function handle(AsikImportService $asik): int
    {
        $result = $asik->syncInbox();
        $this->info("Scanned {$result['scanned_files']} file(s) in {$result['inbox_path']}. Imported: {$result['imported_count']}, Skipped: {$result['skipped_count']}.");

        foreach ($result['errors'] as $err) {
            $this->error("{$err['filename']}: {$err['error']}");
        }

        return $result['ok'] ? self::SUCCESS : self::FAILURE;
    }
}
