<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class LandingCmsController extends Controller
{
    private function settingsPath(): string
    {
        return storage_path('app/landing_settings.json');
    }

    private function mediaDir(): string
    {
        $dir = storage_path('app/landing_media');
        if (!File::exists($dir)) {
            File::makeDirectory($dir, 0755, true);
        }
        return $dir;
    }

    private function defaultSettings(): array
    {
        return [
            'brand_name' => 'NUSA Sehati',
            'brand_subtitle' => 'Kab. Madiun • Jiwan',
            'logo_url' => '/nusa-logo.jpg',
            'hero_bg_url' => '/nusa-hero-bg.jpg',
            'page_bg_url' => '/nusa-bg.jpg',
            'hero_badge' => 'Dinas Kesehatan Kab. Madiun • NUSA Sehati',
            'hero_title' => 'Cek Kesehatan Gratis & Deteksi Dini TBC',
            'hero_highlight' => 'Kabupaten Madiun',
            'hero_description' => 'Portal layanan kesehatan masyarakat terintegrasi SATUSEHAT. Lakukan Cek Mandiri TBC, lihat jadwal Puskesmas Jiwan, dan pantau peta sebaran kesehatan di 15 Kecamatan Kabupaten Madiun.',
            'hero_cta_primary' => 'Cek Mandiri TBC Sekarang',
            'hero_cta_secondary' => 'Login Petugas / Admin',
            'hero_stat_1_label' => 'Sasaran CKG',
            'hero_stat_1_value' => '449.035',
            'hero_stat_2_label' => 'Wilayah GIS',
            'hero_stat_2_value' => '15 Kec.',
            'hero_stat_3_label' => 'Kuota Harian',
            'hero_stat_3_value' => '500/hr',
            'jadwal_title' => 'Jadwal Layanan CKG',
            'jadwal_subtitle' => 'Puskesmas Jiwan (Kab. Madiun)',
            'jadwal_items' => [
                ['hari' => 'Senin - Kamis', 'jam' => '08.00 - 15.00 WIB', 'kuota' => '500 Peserta/Hari'],
                ['hari' => 'Jumat - Sabtu', 'jam' => '08.00 - 15.00 WIB', 'kuota' => '500 Peserta/Hari'],
                ['hari' => 'Minggu', 'jam' => '08.00 - 16.00 WIB', 'kuota' => '500 Peserta/Hari'],
            ],
            'alur_items' => [
                [
                    'step' => '01',
                    'title' => 'Bawa e-KTP Asli',
                    'desc' => 'Datang ke Puskesmas Jiwan atau Posyandu membawa e-KTP. Pendaftaran dilakukan 2 detik tanpa isi formulir berulang.',
                ],
                [
                    'step' => '02',
                    'title' => 'Cek Kesehatan Gratis (CKG)',
                    'desc' => 'Pemeriksaan tekanan darah, gula darah, indeks massa tubuh, serta skrining faktor risiko sesuai kelompok usia.',
                ],
                [
                    'step' => '03',
                    'title' => 'Cek Mandiri & Toraks TBC',
                    'desc' => 'Lakukan skrining gejala atau unggah foto rontgen toraks untuk deteksi dini TB Paru serta tindak lanjut cepat.',
                ],
                [
                    'step' => '04',
                    'title' => 'Terhubung ke SATUSEHAT',
                    'desc' => 'Hasil pemeriksaan tercatat otomatis pada rekam medis nasional SATUSEHAT dan dipetakan untuk program pencegahan daerah.',
                ],
            ],
            'portal_badge' => 'Khusus Pegawai Kesehatan & Admin',
            'portal_title' => 'Portal Pengelolaan Petugas Puskesmas & Admin Dinas Kesehatan',
            'portal_desc' => 'Seluruh hasil Cek Mandiri TBC, pendaftaran e-KTP OCR, Tatalaksana Pasien, Sinkronisasi SATUSEHAT, dan pengaturan .env dikelola secara aman oleh petugas kesehatan & administrator setelah login.',
            'footer_title' => 'NUSA Sehati • Dinas Kesehatan Kab. Madiun',
            'footer_subtitle' => 'Puskesmas Jiwan • Terintegrasi SATUSEHAT Kemenkes RI (IHS: 1000122846)',
        ];
    }

    private function loadSettings(): array
    {
        $defaults = $this->defaultSettings();
        $path = $this->settingsPath();
        if (!File::exists($path)) {
            return $defaults;
        }
        $saved = json_decode(File::get($path), true);
        if (!is_array($saved)) {
            return $defaults;
        }
        return array_replace($defaults, $saved);
    }

    private function authorizeAdmin(Request $request): bool
    {
        $user = AuthController::resolveTokenUser($request);
        return $user && $user->role === 'admin';
    }

    public function show(): JsonResponse
    {
        return response()->json([
            'settings' => $this->loadSettings(),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        if (!$this->authorizeAdmin($request)) {
            return response()->json(['message' => 'Hanya Admin Dinkes yang dapat mengubah konten Landing Page.'], 403);
        }

        $current = $this->loadSettings();
        $stringKeys = [
            'brand_name',
            'brand_subtitle',
            'logo_url',
            'hero_bg_url',
            'page_bg_url',
            'hero_badge',
            'hero_title',
            'hero_highlight',
            'hero_description',
            'hero_cta_primary',
            'hero_cta_secondary',
            'hero_stat_1_label',
            'hero_stat_1_value',
            'hero_stat_2_label',
            'hero_stat_2_value',
            'hero_stat_3_label',
            'hero_stat_3_value',
            'jadwal_title',
            'jadwal_subtitle',
            'portal_badge',
            'portal_title',
            'portal_desc',
            'footer_title',
            'footer_subtitle',
        ];

        foreach ($stringKeys as $key) {
            if ($request->has($key)) {
                $current[$key] = trim((string) $request->input($key));
            }
        }

        if (is_array($request->input('jadwal_items'))) {
            $cleanJadwal = [];
            foreach ($request->input('jadwal_items') as $item) {
                if (!is_array($item)) {
                    continue;
                }
                $hari = trim((string) ($item['hari'] ?? ''));
                $jam = trim((string) ($item['jam'] ?? ''));
                $kuota = trim((string) ($item['kuota'] ?? ''));
                if ($hari !== '' || $jam !== '') {
                    $cleanJadwal[] = ['hari' => $hari, 'jam' => $jam, 'kuota' => $kuota];
                }
            }
            $current['jadwal_items'] = $cleanJadwal;
        }

        if (is_array($request->input('alur_items'))) {
            $cleanAlur = [];
            foreach ($request->input('alur_items') as $idx => $item) {
                if (!is_array($item)) {
                    continue;
                }
                $step = trim((string) ($item['step'] ?? sprintf('%02d', $idx + 1)));
                $title = trim((string) ($item['title'] ?? ''));
                $desc = trim((string) ($item['desc'] ?? ''));
                if ($title !== '' || $desc !== '') {
                    $cleanAlur[] = ['step' => $step, 'title' => $title, 'desc' => $desc];
                }
            }
            $current['alur_items'] = $cleanAlur;
        }

        File::put($this->settingsPath(), json_encode($current, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));

        return response()->json([
            'message' => 'Konten Landing Page berhasil disimpan.',
            'settings' => $current,
        ]);
    }

    public function uploadMedia(Request $request): JsonResponse
    {
        if (!$this->authorizeAdmin($request)) {
            return response()->json(['message' => 'Hanya Admin Dinkes yang dapat mengunggah gambar Landing Page.'], 403);
        }

        $request->validate([
            'slot' => 'required|in:hero_bg,page_bg,logo',
            'file' => 'required|file|mimes:jpg,jpeg,png,webp,svg|max:8192',
        ]);

        $slot = $request->input('slot');
        $file = $request->file('file');
        $ext = strtolower($file->getClientOriginalExtension() ?: 'jpg');
        $filename = $slot . '-' . time() . '.' . $ext;
        $file->move($this->mediaDir(), $filename);

        $url = '/api/v1/landing/media/' . $filename;
        $fieldMap = [
            'hero_bg' => 'hero_bg_url',
            'page_bg' => 'page_bg_url',
            'logo' => 'logo_url',
        ];

        $current = $this->loadSettings();
        $current[$fieldMap[$slot]] = $url;
        File::put($this->settingsPath(), json_encode($current, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));

        return response()->json([
            'message' => 'Gambar berhasil diunggah dan diterapkan.',
            'url' => $url,
            'settings' => $current,
        ]);
    }

    public function resetMedia(Request $request): JsonResponse
    {
        if (!$this->authorizeAdmin($request)) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        $request->validate([
            'slot' => 'required|in:hero_bg,page_bg,logo',
        ]);

        $defaults = $this->defaultSettings();
        $fieldMap = [
            'hero_bg' => 'hero_bg_url',
            'page_bg' => 'page_bg_url',
            'logo' => 'logo_url',
        ];
        $field = $fieldMap[$request->input('slot')];

        $current = $this->loadSettings();
        $current[$field] = $defaults[$field];
        File::put($this->settingsPath(), json_encode($current, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));

        return response()->json([
            'message' => 'Gambar dikembalikan ke bawaan.',
            'settings' => $current,
        ]);
    }

    public function media(string $filename): BinaryFileResponse|JsonResponse
    {
        $safe = basename($filename);
        $path = $this->mediaDir() . DIRECTORY_SEPARATOR . $safe;
        if (!File::exists($path)) {
            return response()->json(['message' => 'Media tidak ditemukan.'], 404);
        }
        return response()->file($path, [
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }
}
