<?php

namespace App\Services;

use App\Models\AggregateDiseaseStat;
use App\Models\Village;
use Illuminate\Support\Facades\File;
use Symfony\Component\Process\Process;

class AsikImportService
{
    public function getInboxPath(): string
    {
        $dir = storage_path('app/asik_inbox');
        if (!File::exists($dir)) {
            File::makeDirectory($dir, 0755, true);
        }
        return $dir;
    }

    public function getHistoryPath(): string
    {
        return storage_path('app/asik_sync_history.json');
    }

    public function getHistory(): array
    {
        $path = $this->getHistoryPath();
        if (!File::exists($path)) {
            return [];
        }
        $data = json_decode(File::get($path), true);
        return is_array($data) ? $data : [];
    }

    protected function appendHistory(array $entry): void
    {
        $history = $this->getHistory();
        array_unshift($history, $entry);
        $history = array_slice($history, 0, 50);
        File::put($this->getHistoryPath(), json_encode($history, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
    }

    protected function runPythonScript(string $script, array $args, int $timeout = 45): Process
    {
        $env = getenv() ?: [];
        $userSite = (getenv('APPDATA') ?: 'C:\\Users\\User\\AppData\\Roaming') . '\\Python\\Python311\\site-packages';
        if (is_dir($userSite)) {
            $env['PYTHONPATH'] = $userSite;
        }
        $process = new Process(array_merge(['python', $script], $args), base_path(), $env);
        $process->setTimeout($timeout);
        $process->run();
        return $process;
    }

    public function importFile(string $filePath, string $source = 'MANUAL_UPLOAD', ?string $originalName = null): array
    {
        if (!File::exists($filePath)) {
            return ['ok' => false, 'error' => "File tidak ditemukan: {$filePath}"];
        }

        $script = base_path('scripts/parse_asik_excel.py');
        $process = $this->runPythonScript($script, [$filePath], 30);

        if (!$process->isSuccessful()) {
            return [
                'ok' => false,
                'error' => trim($process->getErrorOutput() ?: $process->getOutput() ?: 'Gagal menjalankan parser Excel ASIK.'),
            ];
        }

        $parsed = json_decode($process->getOutput(), true);
        if (!is_array($parsed) || !($parsed['ok'] ?? false)) {
            return [
                'ok' => false,
                'error' => $parsed['error'] ?? 'Output parser Excel ASIK tidak valid.',
            ];
        }

        $group = $parsed['group'] === 'lansia' ? 'lansia' : 'dewasa';
        $villagesData = $parsed['villages'] ?? [];
        $updated = 0;

        foreach ($villagesData as $villageName => $vals) {
            $village = Village::where('name', $villageName)->first();
            if (!$village) {
                continue;
            }

            $stat = AggregateDiseaseStat::firstOrNew([
                'village_id' => $village->id,
                'year' => 2026,
            ]);
            if (!$stat->exists) {
                $stat->period = 'Januari-November';
            }

            if ($group === 'lansia') {
                $stat->lansia_screened_dm = $vals['dm_screened'] ?? 0;
                $stat->lansia_dm_cases = $vals['dm_cases'] ?? 0;
                $stat->lansia_dm_history = $vals['dm_history'] ?? 0;
                $stat->lansia_screened_ht = $vals['ht_screened'] ?? 0;
                $stat->lansia_ht_cases = $vals['ht_cases'] ?? 0;
            } else {
                $stat->dewasa_screened_dm = $vals['dm_screened'] ?? 0;
                $stat->dewasa_dm_cases = $vals['dm_cases'] ?? 0;
                $stat->dewasa_dm_history = $vals['dm_history'] ?? 0;
                $stat->dewasa_screened_ht = $vals['ht_screened'] ?? 0;
                $stat->dewasa_ht_cases = $vals['ht_cases'] ?? 0;
            }

            $stat->total_dm_cases =
                (int) $stat->dewasa_dm_cases +
                (int) $stat->dewasa_dm_history +
                (int) $stat->lansia_dm_cases +
                (int) $stat->lansia_dm_history;
            $stat->total_ht_cases = (int) $stat->dewasa_ht_cases + (int) $stat->lansia_ht_cases;
            $stat->total_screened = max((int) $stat->total_screened, (int) ($vals['screened'] ?? 0));
            $stat->save();
            $updated++;
        }

        $entry = [
            'filename' => $originalName ?: basename($filePath),
            'sha256' => hash_file('sha256', $filePath),
            'group' => $group,
            'villages_updated' => $updated,
            'source' => $source,
            'synced_at' => now()->toIso8601String(),
        ];
        $this->appendHistory($entry);

        return [
            'ok' => true,
            'entry' => $entry,
        ];
    }

    public function syncInbox(): array
    {
        $inbox = $this->getInboxPath();
        $gdriveUrl = trim((string) env('ASIK_GDRIVE_FOLDER_URL', ''));
        $watchDir = trim((string) env('ASIK_WATCH_DIR', ''));
        $gdriveSync = null;
        $errors = [];

        if ($gdriveUrl !== '') {
            $script = base_path('scripts/fetch_gdrive_folder.py');
            try {
                $proc = $this->runPythonScript($script, [$gdriveUrl, $inbox], 120);
                if ($proc->isSuccessful()) {
                    $gdriveSync = json_decode($proc->getOutput(), true);
                    foreach ($gdriveSync['errors'] ?? [] as $gErr) {
                        $errors[] = [
                            'filename' => $gErr['file'] ?? 'gdrive',
                            'error' => $gErr['error'] ?? 'Google Drive fetch error',
                        ];
                    }
                } else {
                    $errors[] = [
                        'filename' => 'Google Drive Folder',
                        'error' => trim($proc->getErrorOutput() ?: $proc->getOutput() ?: 'Gagal membaca Google Drive'),
                    ];
                }
            } catch (\Throwable $e) {
                $errors[] = [
                    'filename' => 'Google Drive Folder',
                    'error' => $e->getMessage(),
                ];
            }
        }

        $files = File::glob($inbox . DIRECTORY_SEPARATOR . '*.xlsx') ?: [];
        if ($watchDir !== '' && File::isDirectory($watchDir)) {
            $watchFiles = File::glob(rtrim($watchDir, "\\/") . DIRECTORY_SEPARATOR . 'Agregat-*.xlsx') ?: [];
            $files = array_merge($files, $watchFiles);
        }

        $knownHashes = collect($this->getHistory())->pluck('sha256')->filter()->all();
        $imported = [];
        $skipped = [];

        foreach ($files as $filePath) {
            $hash = hash_file('sha256', $filePath);
            if (in_array($hash, $knownHashes, true)) {
                $skipped[] = basename($filePath);
                continue;
            }

            $source = ($gdriveUrl !== '' && str_starts_with($filePath, $inbox))
                ? 'AUTO_GDRIVE_OR_INBOX'
                : 'AUTO_INBOX';
            $res = $this->importFile($filePath, $source);
            if ($res['ok'] ?? false) {
                $imported[] = $res['entry'];
                $knownHashes[] = $hash;
            } elseif (str_contains((string) ($res['error'] ?? ''), 'Format kolom Excel ASIK tidak dikenali')) {
                $skipped[] = basename($filePath) . ' (format non-desa DM/HT)';
            } else {
                $errors[] = [
                    'filename' => basename($filePath),
                    'error' => $res['error'] ?? 'Unknown error',
                ];
            }
        }

        return [
            'ok' => count($errors) === 0,
            'inbox_path' => $inbox,
            'gdrive_url' => $gdriveUrl ?: null,
            'gdrive_sync' => $gdriveSync,
            'watch_dir' => $watchDir ?: null,
            'scanned_files' => count($files),
            'imported_count' => count($imported),
            'skipped_count' => count($skipped),
            'imported' => $imported,
            'skipped' => $skipped,
            'errors' => $errors,
        ];
    }
}
