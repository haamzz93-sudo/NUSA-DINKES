<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;

class AdminController extends Controller
{
    private const ALLOWED_ENV_KEYS = [
        'APP_NAME',
        'APP_ENV',
        'APP_DEBUG',
        'SATUSEHAT_ENV',
        'SATUSEHAT_ORG_ID',
        'SATUSEHAT_AUTH_URL',
        'SATUSEHAT_FHIR_URL',
        'SATUSEHAT_CLIENT_ID',
        'SATUSEHAT_CLIENT_SECRET',
        'ASIK_GDRIVE_FOLDER_URL',
        'ASIK_WATCH_DIR',
        'MEDGEMMA_PROVIDER',
        'MEDGEMMA_BASE_URL',
        'MEDGEMMA_MODEL',
        'MEDGEMMA_API_KEY',
    ];

    private function authorizeAdmin(Request $request): ?User
    {
        $user = AuthController::resolveTokenUser($request);
        if (!$user || $user->role !== 'admin') {
            return null;
        }
        return $user;
    }

    public function getSettings(Request $request): JsonResponse
    {
        if (!$this->authorizeAdmin($request)) {
            return response()->json(['message' => 'Akses ditolak. Khusus Admin Dinas Kesehatan.'], 403);
        }

        $envValues = $this->readEnvFile();
        $settings = [];
        foreach (self::ALLOWED_ENV_KEYS as $key) {
            $settings[$key] = $envValues[$key] ?? '';
        }

        return response()->json([
            'env' => $settings,
            'has_client_secret' => !empty($envValues['SATUSEHAT_CLIENT_SECRET']),
            'users' => User::select('id', 'name', 'email', 'role', 'nik', 'jabatan', 'faskes', 'created_at')
                ->orderBy('id')
                ->get(),
        ]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        if (!$this->authorizeAdmin($request)) {
            return response()->json(['message' => 'Akses ditolak. Khusus Admin Dinas Kesehatan.'], 403);
        }

        $payload = $request->validate([
            'APP_NAME' => 'nullable|string|max:100',
            'APP_ENV' => 'nullable|in:local,staging,production',
            'APP_DEBUG' => 'nullable|in:true,false',
            'SATUSEHAT_ENV' => 'nullable|in:staging,production',
            'SATUSEHAT_ORG_ID' => 'nullable|string|max:50',
            'SATUSEHAT_AUTH_URL' => 'nullable|url|max:255',
            'SATUSEHAT_FHIR_URL' => 'nullable|url|max:255',
            'SATUSEHAT_CLIENT_ID' => 'nullable|string|max:255',
            'SATUSEHAT_CLIENT_SECRET' => 'nullable|string|max:255',
            'ASIK_GDRIVE_FOLDER_URL' => 'nullable|string|max:500',
            'ASIK_WATCH_DIR' => 'nullable|string|max:500',
            'MEDGEMMA_PROVIDER' => 'nullable|in:ollama,huggingface,openai_compatible',
            'MEDGEMMA_BASE_URL' => 'nullable|url|max:255',
            'MEDGEMMA_MODEL' => 'nullable|string|max:150',
            'MEDGEMMA_API_KEY' => 'nullable|string|max:255',
        ]);

        $envPath = base_path('.env');
        $content = file_exists($envPath) ? file_get_contents($envPath) : '';

        foreach ($payload as $key => $value) {
            if (!in_array($key, self::ALLOWED_ENV_KEYS, true)) {
                continue;
            }
            if (in_array($key, ['SATUSEHAT_CLIENT_SECRET', 'MEDGEMMA_API_KEY'], true) && str_starts_with((string) $value, '***')) {
                continue; // Keep existing secret if masked
            }

            $formatted = preg_match('/\s/', (string) $value) ? '"' . trim((string) $value, '"') . '"' : (string) $value;

            if (preg_match("/^{$key}=.*/m", $content)) {
                $content = preg_replace("/^{$key}=.*/m", "{$key}={$formatted}", $content);
            } else {
                $content .= "\n{$key}={$formatted}";
            }
        }

        file_put_contents($envPath, rtrim($content) . "\n");
        Artisan::call('config:clear');

        return response()->json([
            'message' => 'Konfigurasi .env berhasil diperbarui & config cache dibersihkan.',
        ]);
    }

    public function createUser(Request $request): JsonResponse
    {
        if (!$this->authorizeAdmin($request)) {
            return response()->json(['message' => 'Akses ditolak. Khusus Admin Dinas Kesehatan.'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:6',
            'role' => 'required|in:admin,nakes,kemenkes,dokter_paru',
            'nik' => 'nullable|string|max:20',
            'jabatan' => 'nullable|string|max:100',
            'faskes' => 'required|string|max:150',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
            'nik' => $validated['nik'] ?? null,
            'jabatan' => $validated['jabatan'] ?? 'Petugas Kesehatan',
            'faskes' => $validated['faskes'],
        ]);

        return response()->json([
            'message' => 'Akun pegawai berhasil ditambahkan.',
            'user' => $user->only('id', 'name', 'email', 'role', 'nik', 'jabatan', 'faskes'),
        ], 201);
    }

    public function updateUser(Request $request, int $id): JsonResponse
    {
        if (!$this->authorizeAdmin($request)) {
            return response()->json(['message' => 'Akses ditolak. Khusus Admin Dinas Kesehatan.'], 403);
        }

        $user = User::find($id);
        if (!$user) {
            return response()->json(['message' => 'Akun pegawai tidak ditemukan.'], 404);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'email' => 'required|email|unique:users,email,' . $user->id,
            'password' => 'nullable|string|min:6',
            'role' => 'required|in:admin,nakes,kemenkes,dokter_paru',
            'nik' => 'nullable|string|max:20',
            'jabatan' => 'nullable|string|max:100',
            'faskes' => 'required|string|max:150',
        ]);

        $user->name = $validated['name'];
        $user->email = $validated['email'];
        $user->role = $validated['role'];
        $user->nik = $validated['nik'] ?? null;
        $user->jabatan = $validated['jabatan'] ?? 'Petugas Kesehatan';
        $user->faskes = $validated['faskes'];
        if (!empty($validated['password'])) {
            $user->password = Hash::make($validated['password']);
        }
        $user->save();

        return response()->json([
            'message' => 'Akun pegawai berhasil diperbarui.',
            'user' => $user->only('id', 'name', 'email', 'role', 'nik', 'jabatan', 'faskes'),
        ]);
    }

    public function deleteUser(Request $request, int $id): JsonResponse
    {
        $admin = $this->authorizeAdmin($request);
        if (!$admin) {
            return response()->json(['message' => 'Akses ditolak. Khusus Admin Dinas Kesehatan.'], 403);
        }

        if ($admin->id === $id) {
            return response()->json(['message' => 'Tidak dapat menghapus akun Anda sendiri yang sedang login.'], 422);
        }

        $user = User::find($id);
        if (!$user) {
            return response()->json(['message' => 'Akun pegawai tidak ditemukan.'], 404);
        }

        $user->delete();

        return response()->json([
            'message' => 'Akun pegawai berhasil dihapus.',
        ]);
    }

    public function getPasswordRequests(Request $request): JsonResponse
    {
        $admin = $this->authorizeAdmin($request);
        if (!$admin) {
            return response()->json(['message' => 'Akses ditolak. Khusus Admin Dinas Kesehatan.'], 403);
        }

        $path = storage_path('app/password_requests.json');
        $items = file_exists($path) ? (json_decode((string) file_get_contents($path), true) ?: []) : [];
        $clean = array_values(array_map(
            fn ($item) => collect($item)->except('requested_password_hash')->all(),
            $items
        ));

        return response()->json(['requests' => $clean]);
    }

    public function resolvePasswordRequest(Request $request, string $id): JsonResponse
    {
        $admin = $this->authorizeAdmin($request);
        if (!$admin) {
            return response()->json(['message' => 'Akses ditolak. Khusus Admin Dinas Kesehatan.'], 403);
        }

        $validated = $request->validate([
            'action' => 'required|in:approve,reject',
            'new_password' => 'nullable|string|min:6',
            'admin_note' => 'nullable|string|max:255',
        ]);

        $path = storage_path('app/password_requests.json');
        $items = file_exists($path) ? (json_decode((string) file_get_contents($path), true) ?: []) : [];
        $foundIndex = null;

        foreach ($items as $idx => $item) {
            if (($item['id'] ?? '') === $id) {
                $foundIndex = $idx;
                break;
            }
        }

        if ($foundIndex === null) {
            return response()->json(['message' => 'Permintaan tidak ditemukan.'], 404);
        }

        $reqItem = $items[$foundIndex];

        if ($validated['action'] === 'approve') {
            $user = User::find($reqItem['user_id'] ?? 0);
            if (!$user) {
                return response()->json(['message' => 'Akun pegawai tidak ditemukan.'], 404);
            }

            if (!empty($validated['new_password'])) {
                $user->update(['password' => Hash::make($validated['new_password'])]);
            } elseif (!empty($reqItem['requested_password_hash'])) {
                $user->update(['password' => $reqItem['requested_password_hash']]);
            } else {
                return response()->json(['message' => 'Masukkan kata sandi baru untuk menyetujui permintaan.'], 422);
            }
            $items[$foundIndex]['status'] = 'approved';
        } else {
            $items[$foundIndex]['status'] = 'rejected';
        }

        $items[$foundIndex]['admin_note'] = $validated['admin_note'] ?? null;
        $items[$foundIndex]['resolved_at'] = now()->toIso8601String();
        unset($items[$foundIndex]['requested_password_hash']);

        file_put_contents($path, json_encode($items, JSON_PRETTY_PRINT));

        return response()->json([
            'message' => $validated['action'] === 'approve'
                ? 'Kata sandi pegawai berhasil direset.'
                : 'Permintaan reset password ditolak.',
            'request' => collect($items[$foundIndex])->except('requested_password_hash'),
        ]);
    }

    private function readEnvFile(): array
    {
        $envPath = base_path('.env');
        if (!file_exists($envPath)) {
            return [];
        }

        $result = [];
        foreach (file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
            if (str_starts_with(trim($line), '#') || !str_contains($line, '=')) {
                continue;
            }
            [$k, $v] = explode('=', $line, 2);
            $result[trim($k)] = trim(trim($v), '"\'');
        }
        return $result;
    }
}
