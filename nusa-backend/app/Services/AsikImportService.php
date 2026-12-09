<?php

namespace App\Services;

use App\Models\AggregateDiseaseStat;
use App\Models\TatalaksanaQueue;
use App\Models\Village;
use Carbon\Carbon;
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
        $pythonBin = PHP_OS_FAMILY === 'Windows' ? 'python' : 'python3';
        if (PHP_OS_FAMILY === 'Windows') {
            $userSite = (getenv('APPDATA') ?: 'C:\\Users\\User\\AppData\\Roaming') . '\\Python\\Python311\\site-packages';
            if (is_dir($userSite)) {
                $env['PYTHONPATH'] = $userSite;
            }
        }
        $process = new Process(array_merge([$pythonBin, $script], $args), base_path(), $env);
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

    protected function parseIndonesianDate(?string $raw): ?string
    {
        $raw = trim((string) $raw);
        if ($raw === '' || $raw === '-') {
            return null;
        }
        $months = [
            'jan' => '01', 'januari' => '01',
            'feb' => '02', 'februari' => '02',
            'mar' => '03', 'maret' => '03',
            'apr' => '04', 'april' => '04',
            'mei' => '05',
            'jun' => '06', 'juni' => '06',
            'jul' => '07', 'juli' => '07',
            'agt' => '08', 'agu' => '08', 'agustus' => '08',
            'sep' => '09', 'september' => '09',
            'okt' => '10', 'oktober' => '10',
            'nov' => '11', 'november' => '11',
            'des' => '12', 'desember' => '12',
        ];
        if (preg_match('/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/', $raw, $m)) {
            $mon = $months[strtolower($m[2])] ?? null;
            if ($mon) {
                return sprintf('%04d-%02d-%02d', (int) $m[3], (int) $mon, (int) $m[1]);
            }
        }
        try {
            return Carbon::parse($raw)->format('Y-m-d');
        } catch (\Throwable) {
            return null;
        }
    }

    public function importTatalaksanaJson(string $jsonPath): array
    {
        if (!File::exists($jsonPath)) {
            return ['ok' => false, 'error' => 'File JSON Tatalaksana tidak ditemukan.'];
        }
        $payload = json_decode(File::get($jsonPath), true);
        $rows = is_array($payload['rows'] ?? null) ? $payload['rows'] : [];
        $upserted = 0;

        foreach ($rows as $row) {
            $name = strtoupper(trim((string) ($row['name'] ?? '')));
            if ($name === '') {
                continue;
            }
            $nik = trim((string) ($row['nik'] ?? 'Belum diketahui'));
            if ($nik === '') {
                $nik = 'Belum diketahui';
            }
            $birthDate = $this->parseIndonesianDate($row['birth_date_raw'] ?? null);
            $lastService = $this->parseIndonesianDate($row['last_service_date_raw'] ?? null);
            $gender = ($row['gender'] ?? 'Laki-laki') === 'Perempuan' ? 'Perempuan' : 'Laki-laki';
            $examResult = trim((string) ($row['exam_result'] ?? 'Skrining CKG'));
            $status = ($row['status'] ?? 'belum') === 'selesai' ? 'selesai' : 'belum';

            $existing = TatalaksanaQueue::where('name', $name)
                ->where('birth_date', $birthDate)
                ->where('exam_result', $examResult)
                ->first();

            if ($existing) {
                $updates = ['status' => $status, 'gender' => $gender];
                if ($lastService) {
                    $updates['last_service_date'] = $lastService;
                }
                if ($nik !== 'Belum diketahui' && ($existing->nik === 'Belum diketahui' || !$existing->nik)) {
                    $updates['nik'] = $nik;
                }
                $existing->update($updates);
            } else {
                TatalaksanaQueue::create([
                    'nik' => $nik,
                    'name' => $name,
                    'birth_date' => $birthDate,
                    'gender' => $gender,
                    'village_name' => 'Jiwan',
                    'last_service_date' => $lastService,
                    'exam_result' => $examResult,
                    'cluster' => 'Tatalaksana ASIK',
                    'status' => $status,
                ]);
            }
            $upserted++;
        }

        $entry = [
            'filename' => basename($jsonPath),
            'sha256' => hash_file('sha256', $jsonPath),
            'group' => 'tatalaksana_individu',
            'villages_updated' => $upserted,
            'source' => 'ASIK_TATALAKSANA_WEB',
            'synced_at' => now()->toIso8601String(),
        ];
        $this->appendHistory($entry);

        return [
            'ok' => true,
            'entry' => $entry,
            'upserted' => $upserted,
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

        $tatalaksanaJson = $inbox . DIRECTORY_SEPARATOR . 'asik_tatalaksana_individu.json';
        if (File::exists($tatalaksanaJson)) {
            $tHash = hash_file('sha256', $tatalaksanaJson);
            if (in_array($tHash, $knownHashes, true)) {
                $skipped[] = basename($tatalaksanaJson);
            } else {
                $tRes = $this->importTatalaksanaJson($tatalaksanaJson);
                if ($tRes['ok'] ?? false) {
                    $imported[] = $tRes['entry'];
                    $knownHashes[] = $tHash;
                } else {
                    $errors[] = [
                        'filename' => basename($tatalaksanaJson),
                        'error' => $tRes['error'] ?? 'Tatalaksana JSON import error',
                    ];
                }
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
