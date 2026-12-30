<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AiPromptSettingController extends Controller
{
    private const ALLOWED_ROLES = ['admin', 'nakes', 'dokter_paru'];

    private static function storagePath(): string
    {
        return storage_path('app/ai_prompt_settings.json');
    }

    private static function defaultPrompts(): array
    {
        $now = now()->toIso8601String();
        return [
            [
                'id' => 'prompt_kemenkes_tcm_default',
                'title' => 'Standar Pedoman TBC Kemenkes RI & Konfirmasi TCM',
                'category' => 'tbc_scan',
                'medical_reference' => 'Permenkes RI No. 67 Tahun 2016 tentang Penanggulangan Tuberkulosis & PNPK Tata Laksana Tuberkulosis Kemenkes RI.',
                'system_prompt' => 'Susun pembacaan foto rontgen toraks dan penjelasan hasil skrining TBC secara terarah, tenang, objektif, dan sesuai pedoman Kemenkes RI. Wajib menghubungkan temuan area paru (infiltrat, kavitas, konsolidasi, efusi, fibrosis/bekas TB, pola milier) dengan gejala klinis pasien. Tegaskan bahwa hasil ini adalah skrining awal, bukan diagnosis final; konfirmasi wajib melalui pemeriksaan dahak TCM (GeneXpert) dan verifikasi Dokter Spesialis Paru (Sp.P). Hindari istilah menakut-nakuti atau klaim di luar bukti foto.',
                'is_active' => true,
                'updated_by' => 'Sistem (Default Kemenkes RI)',
                'updated_at' => $now,
            ],
            [
                'id' => 'prompt_edukasi_pasien',
                'title' => 'Edukasi Pasien Awam & Pencegahan Penularan Rumah Tangga',
                'category' => 'tbc_opinion',
                'medical_reference' => 'Buku Saku TBC Kemenkes RI & Strategi TOSS TBC (Temukan, Obati Sampai Sembuh).',
                'system_prompt' => 'Gunakan bahasa Indonesia sehari-hari yang ramah, jelas, dan mudah dipahami masyarakat umum. Tekankan bahwa TBC dapat sembuh tuntas bila diobati dini dengan OAT gratis dari Puskesmas/RS. Berikan poin praktis: langkah pemeriksaan dahak TCM, etika batuk, ventilasi rumah, pemakaian masker, serta anjuran skrining kontak serumah.',
                'is_active' => false,
                'updated_by' => 'Sistem (Default TOSS TBC)',
                'updated_at' => $now,
            ],
            [
                'id' => 'prompt_who_cad_dokter',
                'title' => 'Panduan Evaluasi Klinis Terstruktur (Standar WHO 2021)',
                'category' => 'tbc_opinion',
                'medical_reference' => 'WHO Consolidated Guidelines on Tuberculosis: Module 2 — Screening (2021).',
                'system_prompt' => 'Tulis ringkasan klinis terstruktur untuk mendukung evaluasi dokter: (1) validitas citra & lokasi lesi utama, (2) korelasi dengan gejala kardinal TBC (batuk >= 2 minggu, demam/keringat malam, penurunan BB), (3) pertimbangan diagnosis banding (pneumonia, bekas TB lama, PPOK), dan (4) rekomendasi tindak lanjut TCM GeneXpert atau rujukan Poli DOTS.',
                'is_active' => false,
                'updated_by' => 'Sistem (Default WHO 2021)',
                'updated_at' => $now,
            ],
        ];
    }

    public static function loadAll(): array
    {
        $path = self::storagePath();
        if (!is_file($path)) {
            $defaults = self::defaultPrompts();
            self::saveAll($defaults);
            return $defaults;
        }
        $raw = @file_get_contents($path);
        $decoded = json_decode((string) $raw, true);
        if (!is_array($decoded) || count($decoded) === 0) {
            $defaults = self::defaultPrompts();
            self::saveAll($defaults);
            return $defaults;
        }
        return array_values($decoded);
    }

    private static function saveAll(array $items): void
    {
        $path = self::storagePath();
        $dir = dirname($path);
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
        file_put_contents($path, json_encode(array_values($items), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    }

    /**
     * Used by TbcController to append active Admin/Nakes medical guidance & legal reference
     * to every TBC scan & clinical explanation request so outputs stay structured and grounded.
     */
    public static function getActivePromptDirective(?string $preferredCategory = null): string
    {
        $items = self::loadAll();
        $active = null;
        if ($preferredCategory) {
            foreach ($items as $item) {
                if (!empty($item['is_active']) && ($item['category'] ?? '') === $preferredCategory) {
                    $active = $item;
                    break;
                }
            }
        }
        if (!$active) {
            foreach ($items as $item) {
                if (!empty($item['is_active'])) {
                    $active = $item;
                    break;
                }
            }
        }
        if (!$active) {
            $active = $items[0] ?? null;
        }
        if (!$active) {
            return '';
        }

        $title = trim((string) ($active['title'] ?? 'Standar Medis'));
        $ref = trim((string) ($active['medical_reference'] ?? ''));
        $directive = trim((string) ($active['system_prompt'] ?? ''));

        $block = "ARAHAN MEDIS RESMI DARI ADMIN/NAKES ({$title}):\n{$directive}";
        if ($ref !== '') {
            $block .= "\nDASAR PEDOMAN / RUJUKAN HUKUM MEDIS: {$ref}";
        }
        return $block;
    }

    private function authorizeEditor(Request $request): ?JsonResponse
    {
        $user = $request->attributes->get('nusa_user');
        if (!$user || !in_array($user->role, self::ALLOWED_ROLES, true)) {
            return response()->json([
                'message' => 'Akses ditolak. Pengaturan prompting AI TBC hanya boleh dikelola oleh Admin, Nakes, atau Dokter Paru.',
            ], 403);
        }
        return null;
    }

    public function index(Request $request): JsonResponse
    {
        if ($deny = $this->authorizeEditor($request)) {
            return $deny;
        }
        $items = self::loadAll();
        $active = collect($items)->firstWhere('is_active', true) ?? ($items[0] ?? null);
        return response()->json([
            'active_id' => $active['id'] ?? null,
            'data' => $items,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        if ($deny = $this->authorizeEditor($request)) {
            return $deny;
        }
        $validated = $request->validate([
            'title' => 'required|string|max:160',
            'category' => 'required|in:tbc_scan,tbc_opinion,tbc_patient',
            'medical_reference' => 'nullable|string|max:500',
            'system_prompt' => 'required|string|min:20|max:3000',
            'is_active' => 'boolean',
        ]);

        $user = $request->attributes->get('nusa_user');
        $items = self::loadAll();
        $makeActive = !empty($validated['is_active']);
        if ($makeActive) {
            foreach ($items as &$it) {
                $it['is_active'] = false;
            }
            unset($it);
        }

        $newItem = [
            'id' => 'prompt_' . Str::lower(Str::random(10)),
            'title' => trim($validated['title']),
            'category' => $validated['category'],
            'medical_reference' => trim((string) ($validated['medical_reference'] ?? '')),
            'system_prompt' => trim($validated['system_prompt']),
            'is_active' => $makeActive,
            'updated_by' => $user ? "{$user->name} ({$user->role})" : 'Admin/Nakes',
            'updated_at' => now()->toIso8601String(),
        ];
        array_unshift($items, $newItem);
        self::saveAll($items);

        return response()->json([
            'message' => 'Template prompting medis berhasil ditambahkan.',
            'data' => $newItem,
        ], 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        if ($deny = $this->authorizeEditor($request)) {
            return $deny;
        }
        $validated = $request->validate([
            'title' => 'required|string|max:160',
            'category' => 'required|in:tbc_scan,tbc_opinion,tbc_patient',
            'medical_reference' => 'nullable|string|max:500',
            'system_prompt' => 'required|string|min:20|max:3000',
            'is_active' => 'boolean',
        ]);

        $user = $request->attributes->get('nusa_user');
        $items = self::loadAll();
        $found = false;
        $updatedItem = null;
        $makeActive = array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : null;

        if ($makeActive === true) {
            foreach ($items as &$it) {
                $it['is_active'] = false;
            }
            unset($it);
        }

        foreach ($items as &$it) {
            if (($it['id'] ?? '') === $id) {
                $it['title'] = trim($validated['title']);
                $it['category'] = $validated['category'];
                $it['medical_reference'] = trim((string) ($validated['medical_reference'] ?? ''));
                $it['system_prompt'] = trim($validated['system_prompt']);
                if ($makeActive !== null) {
                    $it['is_active'] = $makeActive;
                }
                $it['updated_by'] = $user ? "{$user->name} ({$user->role})" : 'Admin/Nakes';
                $it['updated_at'] = now()->toIso8601String();
                $updatedItem = $it;
                $found = true;
                break;
            }
        }
        unset($it);

        if (!$found) {
            return response()->json(['message' => 'Template prompting tidak ditemukan.'], 404);
        }

        // Ensure at least one prompt stays active
        if (!collect($items)->contains(fn ($x) => !empty($x['is_active']))) {
            $items[0]['is_active'] = true;
        }

        self::saveAll($items);

        return response()->json([
            'message' => 'Template prompting medis berhasil diperbarui.',
            'data' => $updatedItem,
        ]);
    }

    public function activate(Request $request, string $id): JsonResponse
    {
        if ($deny = $this->authorizeEditor($request)) {
            return $deny;
        }
        $user = $request->attributes->get('nusa_user');
        $items = self::loadAll();
        $found = false;
        foreach ($items as &$it) {
            if (($it['id'] ?? '') === $id) {
                $it['is_active'] = true;
                $it['updated_by'] = $user ? "{$user->name} ({$user->role})" : 'Admin/Nakes';
                $it['updated_at'] = now()->toIso8601String();
                $found = true;
            } else {
                $it['is_active'] = false;
            }
        }
        unset($it);

        if (!$found) {
            return response()->json(['message' => 'Template prompting tidak ditemukan.'], 404);
        }
        self::saveAll($items);

        return response()->json([
            'message' => 'Prompt aktif berhasil diganti dan langsung diterapkan pada pemeriksaan TBC.',
            'data' => $items,
        ]);
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        if ($deny = $this->authorizeEditor($request)) {
            return $deny;
        }
        $items = self::loadAll();
        if (count($items) <= 1) {
            return response()->json([
                'message' => 'Minimal harus ada 1 template prompting medis aktif di dalam sistem.',
            ], 422);
        }
        $filtered = array_values(array_filter($items, fn ($it) => ($it['id'] ?? '') !== $id));
        if (count($filtered) === count($items)) {
            return response()->json(['message' => 'Template prompting tidak ditemukan.'], 404);
        }
        if (!collect($filtered)->contains(fn ($x) => !empty($x['is_active']))) {
            $filtered[0]['is_active'] = true;
        }
        self::saveAll($filtered);

        return response()->json([
            'message' => 'Template prompting medis berhasil dihapus.',
            'data' => $filtered,
        ]);
    }
}
