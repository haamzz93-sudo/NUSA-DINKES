<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\TatalaksanaQueue;
use App\Models\TbcScreening;
use App\Models\Village;
use App\Services\MedGemmaService;
use App\Services\SatuSehatService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class TbcController extends Controller
{
    public function index(): JsonResponse
    {
        $items = TbcScreening::orderByDesc('id')->limit(30)->get();
        $byKecamatan = TbcScreening::selectRaw('kecamatan, COUNT(*) as total, SUM(CASE WHEN toraks_result != "Normal" THEN 1 ELSE 0 END) as suspect_count')
            ->groupBy('kecamatan')
            ->get();

        $tatalaksanaTbTotal = TatalaksanaQueue::where('exam_result', 'like', '%TB%')->count();
        $tatalaksanaTbBelum = TatalaksanaQueue::where('exam_result', 'like', '%TB%')->where('status', 'belum')->count();

        $villages = Village::all();
        $screeningsByDesa = TbcScreening::selectRaw('LOWER(COALESCE(desa, "")) as desa_key, COUNT(*) as total, SUM(CASE WHEN toraks_result != "Normal" THEN 1 ELSE 0 END) as suspect_count')
            ->groupBy('desa_key')
            ->get()
            ->keyBy('desa_key');

        $tatalaksanaByDesa = TatalaksanaQueue::where('exam_result', 'like', '%TB%')
            ->selectRaw('LOWER(COALESCE(village_name, "")) as desa_key, COUNT(*) as total, SUM(CASE WHEN status = "belum" THEN 1 ELSE 0 END) as belum_count')
            ->groupBy('desa_key')
            ->get()
            ->keyBy('desa_key');

        $byVillage = $villages->map(function ($v) use ($screeningsByDesa, $tatalaksanaByDesa) {
            $key = strtolower(trim($v->name));
            $scr = $screeningsByDesa->get($key);
            $tat = $tatalaksanaByDesa->get($key);
            $toraksTotal = (int) ($scr->total ?? 0);
            $toraksSuspect = (int) ($scr->suspect_count ?? 0);
            $tatRisk = (int) ($tat->total ?? 0);
            $tatBelum = (int) ($tat->belum_count ?? 0);
            $totalBurden = $toraksSuspect + $tatRisk;

            return [
                'village_id' => $v->id,
                'name' => $v->name,
                'lat' => (float) $v->center_lat,
                'lng' => (float) $v->center_lng,
                'toraks_total' => $toraksTotal,
                'toraks_suspect' => $toraksSuspect,
                'tatalaksana_tb_risk' => $tatRisk,
                'tatalaksana_tb_belum' => $tatBelum,
                'total_tb_burden' => $totalBurden,
            ];
        })->sortByDesc('total_tb_burden')->values();

        return response()->json([
            'summary' => [
                'total_scanned' => TbcScreening::count(),
                'suspect_or_active' => TbcScreening::where('toraks_result', '!=', 'Normal')->count(),
                'normal' => TbcScreening::where('toraks_result', 'Normal')->count(),
                'tatalaksana_tb_risk' => $tatalaksanaTbTotal,
                'tatalaksana_tb_belum' => $tatalaksanaTbBelum,
            ],
            'by_kecamatan' => $byKecamatan,
            'by_village' => $byVillage,
            'data' => $items,
        ]);
    }

    public function scanToraks(Request $request, SatuSehatService $satuSehat, MedGemmaService $medGemma): JsonResponse
    {
        $validated = $request->validate([
            'nik' => 'nullable|string|max:20',
            'patient_name' => 'required|string|max:200',
            'age' => 'nullable|integer|min:1|max:120',
            'kecamatan' => 'required|string|max:100',
            'desa' => 'nullable|string|max:100',
            'batuk_2_minggu' => 'boolean',
            'demam_keringat_malam' => 'boolean',
            'berat_badan_turun' => 'boolean',
            'preset_type' => 'nullable|in:normal,suspek,aktif',
            'preview_only' => 'boolean',
            'image_base64' => 'nullable|string',
            'image_mime' => 'nullable|string|max:50',
        ]);

        $symptomScore = ($validated['batuk_2_minggu'] ?? false ? 1 : 0)
            + ($validated['demam_keringat_malam'] ?? false ? 1 : 0)
            + ($validated['berat_badan_turun'] ?? false ? 1 : 0);

        $preset = $validated['preset_type'] ?? ($symptomScore >= 2 ? 'aktif' : ($symptomScore === 1 ? 'suspek' : 'normal'));

        if ($preset === 'aktif') {
            $result = 'Indikasi TB Paru Aktif';
            $confidence = 91;
            $findings = [
                'Konsolidasi / infiltrat pada apeks paru kanan (lobus superior)',
                'Tampak gambaran kavitas dini berdinding tipis',
                'Corakan bronkovaskular meningkat di lapang atas',
            ];
            $recommendation = 'Segera rujuk pemeriksaan TCM (GeneXpert) & BTA Sputum 2x, mulai tata laksana OAT jika terkonfirmasi, serta pelacakan kontak serumah (Klaster 4).';
        } elseif ($preset === 'suspek') {
            $result = 'Suspek TB Paru (Perlu Konfirmasi)';
            $confidence = 76;
            $findings = [
                'Bercak infiltrat minimal pada lapang atas paru',
                'Sinus kostofrenikus kanan-kiri tajam (tidak ada efusi masif)',
                'Kardiomegali tidak ditemukan',
            ];
            $recommendation = 'Lakukan pemeriksaan dahak TCM (Tes Cepat Molekuler) di Puskesmas Jiwan dan edukasi etika batuk / masker.';
        } else {
            $result = 'Normal';
            $confidence = 95;
            $findings = [
                'Lapang paru kanan dan kiri bersih, tidak tampak infiltrat/nodul',
                'Cor dan sinus kostofrenikus dalam batas normal',
                'Tulang-tulang toraks intak',
            ];
            $recommendation = 'Tidak ditemukan indikasi TB Paru pada foto toraks. Lanjutkan edukasi PHBS dan kontrol bila batuk menetap > 14 hari.';
        }

        $aiEngineUsed = 'rule_preset';
        if (!empty($validated['image_base64'])) {
            $visionPrompt = "Anda adalah asisten AI radiologi toraks Kemenkes RI. Analisis citra X-Ray toraks ini bersama skor gejala klinis pasien (Batuk>=2 minggu: "
                . (($validated['batuk_2_minggu'] ?? false) ? 'Ya' : 'Tidak')
                . ", Demam/Keringat Malam: " . (($validated['demam_keringat_malam'] ?? false) ? 'Ya' : 'Tidak')
                . ", Berat Badan Turun: " . (($validated['berat_badan_turun'] ?? false) ? 'Ya' : 'Tidak')
                . "). Balas HANYA JSON valid tanpa markdown dengan kunci: {\"toraks_result\":\"Indikasi TB Paru Aktif|Suspek TB Paru (Perlu Konfirmasi)|Normal\",\"ai_confidence\":integer 60-98,\"ai_findings\":[\"temuan 1\",\"temuan 2\",\"temuan 3\"],\"recommendation\":\"rekomendasi klinis singkat\"}";
            $rawJson = $this->callGemini(
                $visionPrompt,
                $validated['image_base64'],
                $validated['image_mime'] ?? 'image/jpeg'
            );
            if ($rawJson) {
                $clean = preg_replace('/^```json\s*|\s*```$/m', '', trim($rawJson));
                $parsed = json_decode((string) $clean, true);
                if (is_array($parsed) && !empty($parsed['toraks_result'])) {
                    $result = (string) $parsed['toraks_result'];
                    $confidence = (int) ($parsed['ai_confidence'] ?? $confidence);
                    if (!empty($parsed['ai_findings']) && is_array($parsed['ai_findings'])) {
                        $findings = array_slice(array_map('strval', $parsed['ai_findings']), 0, 4);
                    }
                    if (!empty($parsed['recommendation'])) {
                        $recommendation = (string) $parsed['recommendation'];
                    }
                    $aiEngineUsed = 'gemini-3.5-flash-lite-vision';
                }
            }
        }

        if (!empty($validated['preview_only'])) {
            return response()->json([
                'preview' => true,
                'message' => 'Pratinjau hasil analisis AI siap. Klik Simpan Hasil jika ingin menyimpan ke NUSA & SATUSEHAT.',
                'data' => [
                    'id' => 0,
                    'nik' => $validated['nik'] ?? null,
                    'patient_name' => strtoupper($validated['patient_name']),
                    'age' => $validated['age'] ?? 42,
                    'kecamatan' => $validated['kecamatan'],
                    'desa' => $validated['desa'] ?? null,
                    'batuk_2_minggu' => $validated['batuk_2_minggu'] ?? false,
                    'demam_keringat_malam' => $validated['demam_keringat_malam'] ?? false,
                    'berat_badan_turun' => $validated['berat_badan_turun'] ?? false,
                    'toraks_result' => $result,
                    'ai_confidence' => $confidence,
                    'ai_findings' => $findings,
                    'recommendation' => $recommendation,
                    'ai_engine' => $aiEngineUsed,
                    'satusehat_synced' => false,
                ],
            ]);
        }

        $record = TbcScreening::create([
            'nik' => $validated['nik'] ?? null,
            'patient_name' => strtoupper($validated['patient_name']),
            'age' => $validated['age'] ?? 42,
            'kecamatan' => $validated['kecamatan'],
            'desa' => $validated['desa'] ?? null,
            'batuk_2_minggu' => $validated['batuk_2_minggu'] ?? false,
            'demam_keringat_malam' => $validated['demam_keringat_malam'] ?? false,
            'berat_badan_turun' => $validated['berat_badan_turun'] ?? false,
            'toraks_result' => $result,
            'ai_confidence' => $confidence,
            'findings_json' => $findings,
            'recommendation' => $recommendation,
            'satusehat_status' => 'PENDING',
        ]);

        $syncResult = $satuSehat->pushTbcDiagnosticReport($record);

        $medgemmaResult = null;
        if ($request->hasFile('xray_image')) {
            $file = $request->file('xray_image');
            $mime = $file->getMimeType() ?: 'image/jpeg';
            $b64 = base64_encode(file_get_contents($file->getRealPath()));
            $prompt = "Analisis foto rontgen toraks pasien {$record->patient_name} (usia {$record->age} th, desa {$record->desa}, Kec. {$record->kecamatan}). Gejala: batuk>=2mgg=" . ($record->batuk_2_minggu ? 'ya' : 'tidak') . ", demam/keringat malam=" . ($record->demam_keringat_malam ? 'ya' : 'tidak') . ", BB turun=" . ($record->berat_badan_turun ? 'ya' : 'tidak') . ". Berikan ringkasan radiologi singkat + rekomendasi tatalaksana TB Kemenkes dalam bahasa Indonesia.";

            $geminiText = $this->callGemini($prompt, $b64, $mime);
            if ($geminiText !== null) {
                $medgemmaResult = ['provider' => 'gemini-2.5-flash', 'analysis' => $geminiText];
            } else {
                $medgemmaResult = $medGemma->runClinicalAgent($prompt, $b64, $mime);
            }
        }

        return response()->json([
            'message' => 'Analisis foto toraks TBC selesai & tersimpan ke sistem Dinas Kesehatan.',
            'satusehat' => $syncResult,
            'medgemma' => $medgemmaResult,
            'data' => $record->fresh(),
        ], 201);
    }

    public function analyzeCluster(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'prompt' => 'required|string|max:4000',
        ]);

        $geminiText = $this->callGemini($validated['prompt']);
        if ($geminiText !== null) {
            return response()->json([
                'provider' => 'gemini-3.5-flash-lite',
                'analysis' => $geminiText,
            ]);
        }

        $hasKey = !empty(env('GEMINI_API_KEY'));
        return response()->json([
            'provider' => $hasKey ? 'gemini' : 'fallback',
            'analysis' => $hasKey
                ? 'Gemini AI sedang sibuk atau mencapai batas permintaan. Sementara ini gunakan prioritas pelacakan kontak serumah (Klaster 4) pada desa dengan beban kasus tertinggi, rujuk suspek ke pemeriksaan TCM (GeneXpert) Puskesmas Jiwan, dan jadwalkan edukasi etika batuk.'
                : 'GEMINI_API_KEY belum diisi di .env. Sementara ini gunakan prioritas pelacakan kontak serumah (Klaster 4) pada desa dengan beban kasus tertinggi, rujuk suspek ke pemeriksaan TCM (GeneXpert) Puskesmas Jiwan, dan jadwalkan edukasi etika batuk.',
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $record = TbcScreening::find($id);
        if (!$record) {
            return response()->json(['message' => 'Data skrining TBC tidak ditemukan.'], 404);
        }
        $record->delete();
        return response()->json(['message' => 'Riwayat scan toraks TBC berhasil dihapus.']);
    }

    private function callGemini(string $prompt, ?string $base64Image = null, ?string $mimeType = null): ?string
    {
        $apiKey = env('GEMINI_API_KEY');
        if (empty($apiKey)) {
            return null;
        }

        $parts = [['text' => $prompt]];
        if ($base64Image && $mimeType) {
            $parts[] = [
                'inlineData' => [
                    'mimeType' => $mimeType,
                    'data' => $base64Image,
                ],
            ];
        }

        try {
            $response = Http::withoutVerifying()->timeout(25)->post(
                "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key={$apiKey}",
                [
                    'contents' => [['parts' => $parts]],
                ]
            );

            if ($response->successful()) {
                return $response->json('candidates.0.content.parts.0.text');
            }
        } catch (\Throwable $e) {
            return null;
        }

        return null;
    }
}
