<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\AsikImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;

class ImportAsikController extends Controller
{
    public function status(AsikImportService $asik): JsonResponse
    {
        return response()->json([
            'inbox_path' => $asik->getInboxPath(),
            'history' => $asik->getHistory(),
        ]);
    }

    public function import(Request $request, AsikImportService $asik): JsonResponse
    {
        if ($request->hasFile('file')) {
            $request->validate([
                'file' => 'required|file|mimes:xlsx|max:20480',
            ]);

            $file = $request->file('file');
            $originalName = $file->getClientOriginalName();
            $targetPath = $asik->getInboxPath() . DIRECTORY_SEPARATOR . $originalName;
            $file->move($asik->getInboxPath(), $originalName);

            $res = $asik->importFile($targetPath, 'MANUAL_UPLOAD', $originalName);
            if (!($res['ok'] ?? false)) {
                return response()->json([
                    'message' => 'Gagal memproses file Excel ASIK.',
                    'error' => $res['error'] ?? 'Format tidak sesuai.',
                ], 422);
            }

            return response()->json([
                'message' => 'Data Excel SehatIndonesiaku (ASIK) berhasil diimpor ke database & Peta GIS.',
                'result' => $res['entry'],
            ]);
        }

        $result = $asik->syncInbox();
        return response()->json([
            'message' => 'Pemindaian otomatis folder asik_inbox selesai.',
            'result' => $result,
        ], $result['ok'] ? 200 : 422);
    }

    public function launchHelper(): JsonResponse
    {
        $script = base_path('scripts/asik_web_helper.py');
        $statusFile = storage_path('app/asik_helper_status.json');
        $userSite = (getenv('APPDATA') ?: 'C:\\Users\\User\\AppData\\Roaming') . '\\Python\\Python311\\site-packages';

        // Server Linux headless (VPS) tidak punya layar desktop untuk login CAPTCHA SehatIndonesiaku
        if (PHP_OS_FAMILY !== 'Windows' && !getenv('DISPLAY') && !getenv('WAYLAND_DISPLAY')) {
            $msg = 'Agen Chrome ASIK membutuhkan layar desktop (mode lokal) agar petugas bisa mengisi CAPTCHA SehatIndonesiaku. Di server cloud/VPS, silakan klik tombol hijau Upload Excel ASIK (.xlsx) atau gunakan Google Drive Sync.';
            @File::put($statusFile, json_encode([
                'state' => 'CLOUD_MODE',
                'message' => $msg,
                'files' => [],
                'updated_at' => now()->toIso8601String(),
            ], JSON_PRETTY_PRINT));

            return response()->json([
                'message' => $msg,
                'headless_vps' => true,
            ]);
        }

        File::put($statusFile, json_encode([
            'state' => 'STARTING',
            'message' => 'Menyiapkan jendela browser Chrome untuk login SehatIndonesiaku...',
            'files' => [],
            'updated_at' => now()->toIso8601String(),
        ], JSON_PRETTY_PRINT));

        if (PHP_OS_FAMILY === 'Windows') {
            $pyExe = 'C:\\Program Files\\Python311\\pythonw.exe';
            if (!file_exists($pyExe)) {
                $pyExe = 'C:\\Program Files\\Python311\\python.exe';
            }
            if (!file_exists($pyExe)) {
                $pyExe = 'python';
            }
            $psCmd = sprintf(
                'powershell -NoProfile -WindowStyle Hidden -Command "$env:PYTHONPATH=\'%s\'; Start-Process -FilePath \'%s\' -ArgumentList \'""%s""\' -WindowStyle Normal"',
                str_replace("'", "''", $userSite),
                str_replace("'", "''", $pyExe),
                str_replace("'", "''", $script)
            );
            pclose(popen($psCmd, 'r'));
        } else {
            if (!function_exists('exec')) {
                $msg = 'Fungsi exec() dinonaktifkan oleh konfigurasi PHP server. Gunakan unggah Excel (.xlsx) via Admin atau Google Drive Sync.';
                @File::put($statusFile, json_encode([
                    'state' => 'ERROR',
                    'message' => $msg,
                    'files' => [],
                    'updated_at' => now()->toIso8601String(),
                ], JSON_PRETTY_PRINT));
                return response()->json(['message' => $msg]);
            }
            @exec('python3 ' . escapeshellarg($script) . ' > /dev/null 2>&1 &');
        }

        return response()->json([
            'message' => 'Agen Chrome lokal diluncurkan. Silakan login & selesaikan CAPTCHA di jendela Chrome yang terbuka.',
        ]);
    }

    public function helperStatus(): JsonResponse
    {
        $statusFile = storage_path('app/asik_helper_status.json');
        if (!File::exists($statusFile)) {
            return response()->json([
                'state' => 'IDLE',
                'message' => 'Agen Chrome belum dijalankan.',
                'files' => [],
            ]);
        }
        $data = json_decode(File::get($statusFile), true);
        return response()->json(is_array($data) ? $data : ['state' => 'IDLE', 'files' => []]);
    }

    public function updateHelperStatus(Request $request): JsonResponse
    {
        $statusFile = storage_path('app/asik_helper_status.json');
        $payload = [
            'state' => (string) $request->input('state', 'IDLE'),
            'message' => (string) $request->input('message', ''),
            'files' => is_array($request->input('files')) ? $request->input('files') : [],
            'updated_at' => now()->toIso8601String(),
        ];
        File::put($statusFile, json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        return response()->json(['ok' => true]);
    }

    public function importTatalaksanaJson(Request $request, AsikImportService $asik): JsonResponse
    {
        if ($request->hasFile('file')) {
            $request->validate([
                'file' => 'required|file|max:51200',
            ]);
            $file = $request->file('file');
            $targetPath = $asik->getInboxPath() . DIRECTORY_SEPARATOR . 'asik_tatalaksana_individu.json';
            $file->move($asik->getInboxPath(), 'asik_tatalaksana_individu.json');
            $res = $asik->importTatalaksanaJson($targetPath);
        } elseif (is_array($request->input('rows'))) {
            $targetPath = $asik->getInboxPath() . DIRECTORY_SEPARATOR . 'asik_tatalaksana_individu.json';
            File::put($targetPath, json_encode([
                'scraped_at' => now()->toIso8601String(),
                'source' => 'ASIK_TATALAKSANA_WEB',
                'total' => count($request->input('rows')),
                'rows' => $request->input('rows'),
            ], JSON_UNESCAPED_UNICODE));
            $res = $asik->importTatalaksanaJson($targetPath);
        } else {
            return response()->json([
                'message' => 'Harap unggah file JSON atau kirim array rows Tatalaksana.',
            ], 422);
        }

        if (!($res['ok'] ?? false)) {
            return response()->json([
                'message' => 'Gagal memproses data Tatalaksana JSON.',
                'error' => $res['error'] ?? 'Format tidak sesuai.',
            ], 422);
        }

        return response()->json([
            'message' => 'Data pasien individu Tatalaksana berhasil diimpor ke database.',
            'result' => $res,
        ]);
    }
}
