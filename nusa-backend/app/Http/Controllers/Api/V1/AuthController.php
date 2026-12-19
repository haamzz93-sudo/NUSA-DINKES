<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $credentials['email'])->first();

        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'message' => 'Email atau kata sandi salah.',
            ], 401);
        }

        $plainToken = Str::random(60);
        $user->update(['api_token' => hash('sha256', $plainToken)]);

        return response()->json([
            'token' => $plainToken,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'nik' => $user->nik,
                'jabatan' => $user->jabatan,
                'faskes' => $user->faskes,
            ],
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $this->resolveTokenUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'nik' => $user->nik,
                'jabatan' => $user->jabatan,
                'faskes' => $user->faskes,
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $user = $this->resolveTokenUser($request);
        if ($user) {
            $user->update(['api_token' => null]);
        }

        return response()->json(['message' => 'Berhasil keluar.']);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $user = $this->resolveTokenUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $validated = $request->validate([
            'current_password' => 'required|string',
            'new_password' => 'required|string|min:6',
        ]);

        if (!Hash::check($validated['current_password'], $user->password)) {
            return response()->json(['message' => 'Kata sandi saat ini tidak sesuai.'], 422);
        }

        $user->update(['password' => Hash::make($validated['new_password'])]);

        return response()->json(['message' => 'Kata sandi berhasil diperbarui.']);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $this->resolveTokenUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:120',
            'nik' => 'nullable|string|max:20',
            'jabatan' => 'nullable|string|max:120',
            'faskes' => 'nullable|string|max:120',
        ]);

        $user->update([
            'name' => $validated['name'],
            'nik' => $validated['nik'] ?? $user->nik,
            'jabatan' => $validated['jabatan'] ?? $user->jabatan,
            'faskes' => $validated['faskes'] ?? $user->faskes,
        ]);

        return response()->json([
            'message' => 'Profil berhasil diperbarui.',
            'user' => $user->only('id', 'name', 'email', 'role', 'nik', 'jabatan', 'faskes'),
        ]);
    }

    public function requestPasswordReset(Request $request): JsonResponse
    {
        $user = $this->resolveTokenUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $validated = $request->validate([
            'reason' => 'required|string|max:255',
            'requested_password' => 'nullable|string|min:6|max:64',
        ]);

        $path = storage_path('app/password_requests.json');
        $items = file_exists($path) ? (json_decode((string) file_get_contents($path), true) ?: []) : [];

        $newReq = [
            'id' => uniqid('req_'),
            'user_id' => $user->id,
            'user_name' => $user->name,
            'user_email' => $user->email,
            'user_role' => $user->role,
            'reason' => $validated['reason'],
            'has_requested_password' => !empty($validated['requested_password']),
            'requested_password_hash' => !empty($validated['requested_password'])
                ? Hash::make($validated['requested_password'])
                : null,
            'status' => 'pending',
            'admin_note' => null,
            'created_at' => now()->toIso8601String(),
            'resolved_at' => null,
        ];

        array_unshift($items, $newReq);
        file_put_contents($path, json_encode(array_slice($items, 0, 100), JSON_PRETTY_PRINT));

        return response()->json([
            'message' => 'Permintaan reset password berhasil dikirim ke Admin Dinas Kesehatan.',
            'request' => collect($newReq)->except('requested_password_hash'),
        ], 201);
    }

    public function myPasswordRequests(Request $request): JsonResponse
    {
        $user = $this->resolveTokenUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $path = storage_path('app/password_requests.json');
        $items = file_exists($path) ? (json_decode((string) file_get_contents($path), true) ?: []) : [];
        $mine = array_values(array_map(
            fn ($item) => collect($item)->except('requested_password_hash')->all(),
            array_filter($items, fn ($item) => ($item['user_id'] ?? null) === $user->id)
        ));

        return response()->json(['requests' => $mine]);
    }

    public function forgotPasswordRequest(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'reason' => 'required|string|max:255',
            'requested_password' => 'nullable|string|min:6|max:64',
        ]);

        $user = User::where('email', $validated['email'])->first();
        if (!$user) {
            return response()->json([
                'message' => 'Email pegawai tidak terdaftar di sistem NUSA Sehati.',
            ], 404);
        }

        $path = storage_path('app/password_requests.json');
        $items = file_exists($path) ? (json_decode((string) file_get_contents($path), true) ?: []) : [];

        $newReq = [
            'id' => uniqid('req_'),
            'user_id' => $user->id,
            'user_name' => $user->name,
            'user_email' => $user->email,
            'user_role' => $user->role,
            'reason' => $validated['reason'],
            'has_requested_password' => !empty($validated['requested_password']),
            'requested_password_hash' => !empty($validated['requested_password'])
                ? Hash::make($validated['requested_password'])
                : null,
            'status' => 'pending',
            'admin_note' => null,
            'created_at' => now()->toIso8601String(),
            'resolved_at' => null,
        ];

        array_unshift($items, $newReq);
        file_put_contents($path, json_encode(array_slice($items, 0, 100), JSON_PRETTY_PRINT));

        return response()->json([
            'message' => 'Permintaan reset kata sandi telah dikirim ke Admin Dinas Kesehatan.',
        ], 201);
    }

    public static function resolveTokenUser(Request $request): ?User
    {
        $token = $request->bearerToken();
        if (!$token) {
            return null;
        }

        return User::where('api_token', hash('sha256', $token))->first();
    }
}
