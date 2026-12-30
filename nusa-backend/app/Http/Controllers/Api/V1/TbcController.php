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
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class TbcController extends Controller
{
    public function index(): JsonResponse
    {
        $items = TbcScreening::orderByDesc('id')->limit(120)->get()->map(function ($item) {
            $item->xray_image_url = !empty($item->xray_image_path)
                ? url('/api/v1/tbc/xray-image/' . basename($item->xray_image_path))
                : null;
            return $item;
        });

        $hasCorrected = Schema::hasColumn('tbc_screenings', 'doctor_corrected_result');
        $hasFeedbackCol = Schema::hasColumn('tbc_screenings', 'doctor_feedback');
        $effectiveExpr = $hasCorrected
            ? 'COALESCE(NULLIF(doctor_corrected_result, ""), toraks_result)'
            : 'toraks_result';

        $byKecamatan = TbcScreening::selectRaw("kecamatan, COUNT(*) as total, SUM(CASE WHEN {$effectiveExpr} != \"Normal\" THEN 1 ELSE 0 END) as suspect_count")
            ->groupBy('kecamatan')
            ->get();

        $tatalaksanaTbTotal = TatalaksanaQueue::where('exam_result', 'like', '%TB%')->count();
        $tatalaksanaTbBelum = TatalaksanaQueue::where('exam_result', 'like', '%TB%')->where('status', 'belum')->count();

        $villages = Village::all();
        $screeningsByDesaQuery = TbcScreening::selectRaw("LOWER(COALESCE(desa, \"\")) as desa_key, COUNT(*) as total, SUM(CASE WHEN {$effectiveExpr} != \"Normal\" THEN 1 ELSE 0 END) as suspect_count");
        if ($hasFeedbackCol) {
            $screeningsByDesaQuery->whereIn('doctor_feedback', ['sesuai', 'belum_sesuai', 'setuju', 'tidak_setuju']);
        }
        $screeningsByDesa = $screeningsByDesaQuery->groupBy('desa_key')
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

        $hasFeedback = Schema::hasColumn('tbc_screenings', 'doctor_feedback');
        $verificationStats = [
            'pending' => $hasFeedback ? TbcScreening::whereNull('doctor_feedback')->count() : TbcScreening::count(),
            'sesuai' => $hasFeedback ? TbcScreening::whereIn('doctor_feedback', ['sesuai', 'setuju'])->count() : 0,
            'belum_sesuai' => $hasFeedback ? TbcScreening::whereIn('doctor_feedback', ['belum_sesuai', 'tidak_setuju'])->count() : 0,
            'pendapat_kedua' => $hasFeedback ? TbcScreening::where('doctor_feedback', 'pendapat_kedua')->count() : 0,
        ];

        return response()->json([
            'summary' => [
                'total_scanned' => TbcScreening::count(),
                'suspect_or_active' => TbcScreening::whereRaw("{$effectiveExpr} != ?", ['Normal'])->count(),
                'normal' => TbcScreening::whereRaw("{$effectiveExpr} = ?", ['Normal'])->count(),
                'tatalaksana_tb_risk' => $tatalaksanaTbTotal,
                'tatalaksana_tb_belum' => $tatalaksanaTbBelum,
            ],
            'verification_stats' => $verificationStats,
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
            'preview_only' => 'boolean',
            'image_base64' => 'nullable|string',
            'image_mime' => 'nullable|string|max:50',
            'ai_clinical_analysis' => 'nullable|string|max:5000',
        ]);

        if (empty($validated['image_base64']) && !$request->hasFile('xray_image')) {
            return response()->json([
                'message' => 'Foto rontgen (X-Ray) toraks wajib diunggah untuk analisis AI real (non-dummy).',
            ], 422);
        }

        $b64Input = $validated['image_base64'] ?? null;
        $mimeInput = $validated['image_mime'] ?? 'image/jpeg';
        if (empty($b64Input) && $request->hasFile('xray_image')) {
            $file = $request->file('xray_image');
            $mimeInput = $file->getMimeType() ?: 'image/jpeg';
            $b64Input = base64_encode(file_get_contents($file->getRealPath()));
        }

        $xrayDetail = [
            'probabilitas' => ['tb_aktif' => 0, 'bekas_tb' => 0, 'normal' => 0],
            'keparahan' => '-',
            'tanda_radiologi' => [
                'lokasi_lesi' => '-',
                'infiltrat' => '-',
                'kavitas' => '-',
                'konsolidasi' => '-',
                'efusi_pleura' => '-',
                'fibrosis_kalsifikasi' => '-',
                'milier' => '-',
            ],
            'kesimpulan_klinis' => '',
            'heatmap_zones' => [],
        ];
        if (!empty($validated['ai_clinical_analysis'])) {
            $xrayDetail['ai_clinical_analysis'] = $validated['ai_clinical_analysis'];
        }

        $adminDirective = AiPromptSettingController::getActivePromptDirective('tbc_scan');
        $visionPrompt = "Anda adalah asisten AI radiologi toraks Kemenkes RI yang membantu dokter paru membaca foto X-Ray TBC.\n"
            . ($adminDirective !== '' ? $adminDirective . "\n\n" : '')
            . "LANGKAH 1 (VALIDASI CITRA WAJIB): Periksa terlebih dahulu apakah gambar ini benar-benar foto rontgen (X-Ray) toraks/dada/paru-paru manusia.\n"
            . "Jika gambar BUKAN foto rontgen toraks (misalnya poster, teks pengumuman, foto wajah/orang, pemandangan, objek lain, atau gambar tidak valid), WAJIB balas JSON dengan:\n"
            . "{\"is_chest_xray\":false,\"toraks_result\":\"Bukan Foto Rontgen Toraks\",\"ai_confidence\":0,\"ai_findings\":[\"Gambar yang diunggah bukan merupakan foto rontgen (X-Ray) toraks/paru-paru\",\"Pembacaan 7 parameter radiologi paru tidak dapat dilakukan\"],\"recommendation\":\"Mohon unggah ulang foto rontgen (X-Ray) toraks PA/AP yang valid.\",\"probabilitas\":{\"tb_aktif\":0,\"bekas_tb\":0,\"normal\":0},\"keparahan\":\"Tidak Valid\",\"tanda_radiologi\":{\"lokasi_lesi\":\"Tidak valid (bukan foto rontgen toraks)\",\"infiltrat\":\"Tidak dapat dinilai\",\"kavitas\":\"Tidak dapat dinilai\",\"konsolidasi\":\"Tidak dapat dinilai\",\"efusi_pleura\":\"Tidak dapat dinilai\",\"fibrosis_kalsifikasi\":\"Tidak dapat dinilai\",\"milier\":\"Tidak dapat dinilai\"},\"kesimpulan_klinis\":\"Foto yang diunggah bukan foto rontgen (X-Ray) paru-paru/toraks, sehingga tidak dapat dianalisis untuk skrining TBC.\",\"heatmap_zones\":[]}\n\n"
            . "LANGKAH 2: Jika gambar BENAR-BENAR foto rontgen toraks, analisis citra X-Ray toraks ini bersama skor gejala klinis pasien (Batuk>=2 minggu: "
            . (($validated['batuk_2_minggu'] ?? false) ? 'Ya' : 'Tidak')
            . ", Demam/Keringat Malam: " . (($validated['demam_keringat_malam'] ?? false) ? 'Ya' : 'Tidak')
            . ", Berat Badan Turun: " . (($validated['berat_badan_turun'] ?? false) ? 'Ya' : 'Tidak')
            . ").\n"
            . "Evaluasi 7 tanda khas dokter paru: Lokasi Lesi, Infiltrat, Kavitas, Konsolidasi, Efusi Pleura, Fibrosis/Kalsifikasi (bekas TBC), dan Milier.\n"
            . "Balas HANYA JSON valid tanpa markdown dengan struktur persis:\n"
            . "{\"is_chest_xray\":true,\"toraks_result\":\"Indikasi TB Paru Aktif|Suspek TB Paru (Perlu Konfirmasi)|Normal\",\"ai_confidence\":integer 60-98,\"ai_findings\":[\"temuan 1\",\"temuan 2\",\"temuan 3\",\"temuan 4\"],\"recommendation\":\"rekomendasi tatalaksana Kemenkes singkat\",\"probabilitas\":{\"tb_aktif\":int,\"bekas_tb\":int,\"normal\":int},\"keparahan\":\"Minimal|Moderat|Luas|Milier|Normal\",\"tanda_radiologi\":{\"lokasi_lesi\":\"...\",\"infiltrat\":\"...\",\"kavitas\":\"...\",\"konsolidasi\":\"...\",\"efusi_pleura\":\"...\",\"fibrosis_kalsifikasi\":\"...\",\"milier\":\"...\"},\"kesimpulan_klinis\":\"kesimpulan singkat gaya dokter paru\",\"heatmap_zones\":[{\"x\":37,\"y\":30,\"radius\":22,\"severity\":\"aktif\",\"label\":\"Apeks Kanan\"}]}";

        $aiEngineUsed = null;
        $parsed = null;
        $geminiRes = $this->callGeminiWithMeta($visionPrompt, $b64Input, $mimeInput);
        $rawJson = $geminiRes['text'] ?? null;
        if ($rawJson) {
            $clean = preg_replace('/^```(?:json)?\s*|\s*```$/m', '', trim($rawJson));
            $decoded = json_decode((string) $clean, true);
            if (!is_array($decoded) && preg_match('/\{.*\}/s', (string) $clean, $m)) {
                $decoded = json_decode($m[0], true);
            }
            if (is_array($decoded) && !empty($decoded['toraks_result'])) {
                $parsed = $decoded;
                $aiEngineUsed = 'gemini-vision (' . ($geminiRes['model'] ?? 'gemini-3.5-flash-lite') . ')';
            }
        }

        if (!$parsed) {
            $mgRes = $medGemma->runClinicalAgent($visionPrompt, $b64Input, $mimeInput, 'TBC Scan Toraks');
            $mgText = trim((string) ($mgRes['answer'] ?? ''));
            if ($mgText !== '') {
                $clean = preg_replace('/^```(?:json)?\s*|\s*```$/m', '', $mgText);
                $decoded = json_decode((string) $clean, true);
                if (!is_array($decoded) && preg_match('/\{.*\}/s', (string) $clean, $m)) {
                    $decoded = json_decode($m[0], true);
                }
                if (is_array($decoded) && !empty($decoded['toraks_result'])) {
                    $parsed = $decoded;
                    $aiEngineUsed = ($mgRes['provider'] ?? 'ollama') . ':' . ($mgRes['model'] ?? 'medgemma2');
                }
            }
        }

        if (!$parsed) {
            return response()->json([
                'message' => 'Layanan AI Vision (Gemini & MedGemma 2) sedang sibuk atau tidak merespons. Silakan coba beberapa saat lagi (tanpa fallback dummy).',
            ], 503);
        }

        $result = (string) $parsed['toraks_result'];
        $confidence = (int) ($parsed['ai_confidence'] ?? 0);
        $findings = !empty($parsed['ai_findings']) && is_array($parsed['ai_findings'])
            ? array_slice(array_map('strval', $parsed['ai_findings']), 0, 5)
            : [];
        $recommendation = (string) ($parsed['recommendation'] ?? '');
        if (!empty($parsed['probabilitas']) && is_array($parsed['probabilitas'])) {
            $xrayDetail['probabilitas'] = [
                'tb_aktif' => (int) ($parsed['probabilitas']['tb_aktif'] ?? 0),
                'bekas_tb' => (int) ($parsed['probabilitas']['bekas_tb'] ?? 0),
                'normal' => (int) ($parsed['probabilitas']['normal'] ?? 0),
            ];
        }
        if (!empty($parsed['keparahan'])) {
            $xrayDetail['keparahan'] = (string) $parsed['keparahan'];
        }
        if (!empty($parsed['tanda_radiologi']) && is_array($parsed['tanda_radiologi'])) {
            foreach (array_keys($xrayDetail['tanda_radiologi']) as $key) {
                if (!empty($parsed['tanda_radiologi'][$key])) {
                    $xrayDetail['tanda_radiologi'][$key] = (string) $parsed['tanda_radiologi'][$key];
                }
            }
        }
        if (!empty($parsed['kesimpulan_klinis'])) {
            $xrayDetail['kesimpulan_klinis'] = (string) $parsed['kesimpulan_klinis'];
        }
        if (isset($parsed['heatmap_zones']) && is_array($parsed['heatmap_zones'])) {
            $xrayDetail['heatmap_zones'] = array_slice($parsed['heatmap_zones'], 0, 4);
        }

        if (($parsed['is_chest_xray'] ?? true) !== false) {
            $cnn = $this->callCnnGradCam($b64Input, $mimeInput);
            if ($cnn !== null) {
                $xrayDetail['cnn_model'] = $cnn['model'] ?? 'DenseNet121 (torchxrayvision)';
                $xrayDetail['cnn_target_pathology'] = $cnn['target_pathology'] ?? null;
                $xrayDetail['cnn_tb_score'] = $cnn['cnn_tb_score'] ?? null;
                $xrayDetail['cnn_top_findings'] = $cnn['top_findings'] ?? null;
                $xrayDetail['gradcam_overlay_base64'] = $cnn['gradcam_overlay_base64'] ?? null;
                if (!empty($cnn['heatmap_zones']) && is_array($cnn['heatmap_zones'])) {
                    $xrayDetail['heatmap_zones'] = $cnn['heatmap_zones'];
                }
                $aiEngineUsed = ($aiEngineUsed ?: 'gemini-vision') . ' + DenseNet121-GradCAM';
            }
        }

        $aiUsage = $this->recordAndBuildAiUsage($geminiRes, $aiEngineUsed);

        if (!empty($validated['preview_only'])) {
            return response()->json([
                'preview' => true,
                'message' => 'Pratinjau hasil analisis AI siap. Klik Simpan Hasil jika ingin menyimpan ke NUSA & SATUSEHAT.',
                'ai_usage' => $aiUsage,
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
                    'findings_json' => $findings,
                    'ai_findings' => $findings,
                    'xray_detail_json' => $xrayDetail,
                    'recommendation' => $recommendation,
                    'ai_engine' => $aiEngineUsed,
                    'satusehat_synced' => false,
                ],
            ]);
        }

        $createPayload = [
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
            'recommendation' => mb_substr($recommendation, 0, 250),
            'satusehat_status' => 'PENDING',
        ];
        if (Schema::hasColumn('tbc_screenings', 'xray_detail_json')) {
            $createPayload['xray_detail_json'] = $xrayDetail;
        }
        if (!empty($validated['image_base64']) && Schema::hasColumn('tbc_screenings', 'xray_image_path')) {
            $savedFilename = $this->storeXrayBase64($validated['image_base64'], $validated['image_mime'] ?? 'image/jpeg');
            if ($savedFilename) {
                $createPayload['xray_image_path'] = $savedFilename;
            }
        }
        $record = TbcScreening::create($createPayload);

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

        $fresh = $record->fresh();
        if ($fresh && !empty($fresh->xray_image_path)) {
            $fresh->xray_image_url = url('/api/v1/tbc/xray-image/' . basename($fresh->xray_image_path));
        }

        return response()->json([
            'message' => 'Analisis foto toraks TBC selesai & tersimpan ke sistem Dinas Kesehatan.',
            'satusehat' => $syncResult,
            'medgemma' => $medgemmaResult,
            'ai_usage' => $aiUsage,
            'data' => $fresh,
        ], 201);
    }

    public function analyzeCluster(Request $request, MedGemmaService $medGemma): JsonResponse
    {
        $validated = $request->validate([
            'prompt' => 'required|string|max:4000',
        ]);

        $adminDirective = AiPromptSettingController::getActivePromptDirective('tbc_opinion');
        $finalPrompt = $adminDirective !== ''
            ? $adminDirective . "\n\nDATA & PERTANYAAN PASIEN:\n" . $validated['prompt']
            : $validated['prompt'];

        $geminiText = $this->callGemini($finalPrompt);
        if ($geminiText !== null) {
            return response()->json([
                'provider' => 'gemini',
                'analysis' => $geminiText,
            ]);
        }

        $mgRes = $medGemma->runClinicalAgent($finalPrompt, null, 'image/jpeg', 'Analisis Klinis TBC');
        if (($mgRes['ok'] ?? false) && !empty($mgRes['answer'])) {
            return response()->json([
                'provider' => ($mgRes['provider'] ?? 'ollama') . ':' . ($mgRes['model'] ?? 'medgemma2'),
                'analysis' => $mgRes['answer'],
            ]);
        }

        return response()->json([
            'provider' => 'unavailable',
            'analysis' => 'Layanan Gemini AI & MedGemma 2 sedang sibuk atau mencapai batas permintaan. Silakan coba klik ulang beberapa saat lagi.',
        ], 503);
    }

    public function medgemmaOpinion(Request $request, MedGemmaService $medGemma): JsonResponse
    {
        $validated = $request->validate([
            'prompt' => 'required|string|max:2500',
            'image_base64' => 'nullable|string',
            'image_mime' => 'nullable|string|max:50',
            'ai_clinical_analysis' => 'nullable|string|max:5000',
        ]);

        $adminDirective = AiPromptSettingController::getActivePromptDirective('tbc_opinion');
        $finalPrompt = $adminDirective !== ''
            ? $adminDirective . "\n\nDATA & PERTANYAAN PASIEN:\n" . $validated['prompt']
            : $validated['prompt'];

        $res = $medGemma->runClinicalAgent(
            $finalPrompt,
            $validated['image_base64'] ?? null,
            $validated['image_mime'] ?? 'image/jpeg',
            'Cek Mandiri Masyarakat'
        );

        return response()->json([
            'ok' => $res['ok'] ?? false,
            'provider' => $res['provider'] ?? 'ollama',
            'model' => $res['model'] ?? 'medgemma2',
            'fallback_from' => $res['fallback_from'] ?? null,
            'analysis' => $res['answer'] ?? $res['error'] ?? 'Opini MedGemma 2 belum tersedia.',
        ]);
    }

    public function submitFeedback(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'doctor_feedback' => 'required|in:sesuai,belum_sesuai,setuju,tidak_setuju,pendapat_kedua',
            'doctor_notes' => 'nullable|string|max:1000',
            'doctor_corrected_result' => 'nullable|in:Normal,Suspek TB Paru (Perlu Konfirmasi),Indikasi TB Paru Aktif',
        ]);

        $record = TbcScreening::find($id);
        if (!$record) {
            return response()->json(['message' => 'Data skrining TBC tidak ditemukan.'], 404);
        }

        $normalized = match ($validated['doctor_feedback']) {
            'setuju' => 'sesuai',
            'tidak_setuju' => 'belum_sesuai',
            default => $validated['doctor_feedback'],
        };

        if (Schema::hasColumn('tbc_screenings', 'doctor_feedback')) {
            $user = $request->attributes->get('nusa_user');
            $verifier = $user ? "{$user->name} ({$user->role})" : 'Dokter Paru';
            $updateData = [
                'doctor_feedback' => $normalized,
                'doctor_notes' => $validated['doctor_notes'] ?? null,
                'verified_by' => $verifier,
            ];
            if (Schema::hasColumn('tbc_screenings', 'doctor_corrected_result')) {
                $updateData['doctor_corrected_result'] = $normalized === 'belum_sesuai'
                    ? ($validated['doctor_corrected_result'] ?? null)
                    : null;
            }
            $record->update($updateData);
        }

        $fresh = $record->fresh();
        if ($fresh && !empty($fresh->xray_image_path)) {
            $fresh->xray_image_url = url('/api/v1/tbc/xray-image/' . basename($fresh->xray_image_path));
        }

        $effectiveResult = $fresh?->doctor_corrected_result ?: $fresh?->toraks_result;
        $followUpAction = match ($normalized) {
            'sesuai' => $effectiveResult === 'Normal'
                ? 'Sesuai AI (Normal) — Skrining selesai, pasien tidak masuk klaster risiko TBC di Peta GIS.'
                : 'Sesuai AI — Diteruskan ke Poli DOTS / Terapi OAT & dipetakan aktif di Peta GIS Kab. Madiun.',
            'belum_sesuai' => 'Belum Sesuai AI — Koreksi Dokter Paru disimpan; arahkan ke evaluasi ulang / TCM GeneXpert & sinkron ke Peta GIS.',
            default => 'Minta Pendapat Kedua — Dijadwalkan konsultasi lanjutan / foto ulang / CT-Scan Thorax.',
        };

        return response()->json([
            'message' => 'Verifikasi Dokter Paru berhasil disimpan & disinkronkan ke Peta GIS.',
            'follow_up_action' => $followUpAction,
            'data' => $fresh,
        ]);
    }

    public function serveXrayImage(string $filename)
    {
        $safe = basename($filename);
        $path = storage_path('app/tbc_xrays/' . $safe);
        if (!is_file($path)) {
            abort(404);
        }
        $mime = mime_content_type($path) ?: 'image/jpeg';
        if (!in_array($mime, ['image/jpeg', 'image/png'], true)) {
            abort(403);
        }
        return response()->file($path, [
            'Content-Type' => $mime,
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }

    private function storeXrayBase64(string $base64, string $mime): ?string
    {
        $raw = base64_decode($base64, true);
        if ($raw === false || strlen($raw) < 100 || strlen($raw) > 5 * 1024 * 1024) {
            return null;
        }
        $imgInfo = @getimagesizefromstring($raw);
        $detectedMime = is_array($imgInfo) ? ($imgInfo['mime'] ?? '') : '';
        if (!in_array($detectedMime, ['image/jpeg', 'image/png'], true)) {
            return null;
        }
        $ext = $detectedMime === 'image/png' ? 'png' : 'jpg';
        $dir = storage_path('app/tbc_xrays');
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
        $filename = uniqid('xray_', true) . '.' . $ext;
        file_put_contents($dir . '/' . $filename, $raw);
        return $filename;
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $user = $request->attributes->get('nusa_user');
        if ($user && !in_array($user->role, ['admin', 'nakes'], true)) {
            return response()->json(['message' => 'Akses ditolak. Hanya Admin atau Petugas Nakes yang dapat menghapus riwayat scan.'], 403);
        }

        $record = TbcScreening::find($id);
        if (!$record) {
            return response()->json(['message' => 'Data skrining TBC tidak ditemukan.'], 404);
        }
        $record->delete();
        return response()->json(['message' => 'Riwayat scan toraks TBC berhasil dihapus.']);
    }

    private function buildPresetXrayDetail(string $preset): array
    {
        if ($preset === 'aktif') {
            return [
                'probabilitas' => ['tb_aktif' => 87, 'bekas_tb' => 10, 'normal' => 3],
                'keparahan' => 'Moderat',
                'tanda_radiologi' => [
                    'lokasi_lesi' => 'Apeks / puncak paru kanan (lobus superior), kecurigaan fokus sekunder di lapang atas kiri',
                    'infiltrat' => 'Tampak bercak-bercak putih tidak tegas (infiltrat) di lobus superior kanan (peradangan aktif)',
                    'kavitas' => 'Terdeteksi rongga kavitas dini berdinding tipis ± 1.8 cm (risiko penularan tinggi)',
                    'konsolidasi' => 'Konsolidasi fokal ringan di sekitar apeks kanan',
                    'efusi_pleura' => 'Tidak tampak efusi pleura (sudut kostofrenikus kanan & kiri tajam)',
                    'fibrosis_kalsifikasi' => 'Minimal / tidak dominan jaringan parut lama',
                    'milier' => 'Tidak tampak pola bintik milier difus',
                ],
                'kesimpulan_klinis' => 'Mendukung TBC Paru Aktif di apeks paru kanan dengan kavitas dini, tanpa efusi pleura. Tingkat keparahan: Moderat.',
                'heatmap_zones' => [
                    ['x' => 37, 'y' => 30, 'radius' => 24, 'severity' => 'aktif', 'label' => 'Infiltrat & Kavitas Apeks Kanan'],
                    ['x' => 62, 'y' => 38, 'radius' => 18, 'severity' => 'suspek', 'label' => 'Corakan Bronkovaskular Atas Kiri'],
                ],
            ];
        }

        if ($preset === 'suspek') {
            return [
                'probabilitas' => ['tb_aktif' => 42, 'bekas_tb' => 36, 'normal' => 22],
                'keparahan' => 'Minimal',
                'tanda_radiologi' => [
                    'lokasi_lesi' => 'Lapang atas-tengah paru kanan/kiri',
                    'infiltrat' => 'Bercak infiltrat minimal tidak tegas pada lapang atas paru',
                    'kavitas' => 'Belum tampak rongga kavitas yang jelas',
                    'konsolidasi' => 'Tidak tampak konsolidasi lobaris padat',
                    'efusi_pleura' => 'Sudut kostofrenikus tajam, tidak tampak cairan pleura',
                    'fibrosis_kalsifikasi' => 'Garis fibrotik ringan (perlu bandingkan foto lama untuk bedakan TBC aktif vs bekas TBC)',
                    'milier' => 'Tidak tampak pola milier',
                ],
                'kesimpulan_klinis' => 'Suspek TB Paru dengan lesi minimal. Perlu konfirmasi TCM GeneXpert dahak untuk membedakan TBC aktif vs bekas TBC.',
                'heatmap_zones' => [
                    ['x' => 39, 'y' => 48, 'radius' => 22, 'severity' => 'suspek', 'label' => 'Infiltrat Minimal Lapang Atas'],
                ],
            ];
        }

        return [
            'probabilitas' => ['tb_aktif' => 3, 'bekas_tb' => 5, 'normal' => 92],
            'keparahan' => 'Normal',
            'tanda_radiologi' => [
                'lokasi_lesi' => 'Tidak ada lesi fokal pada kedua lapang paru',
                'infiltrat' => 'Tidak tampak bercak infiltrat',
                'kavitas' => 'Tidak tampak rongga kavitas',
                'konsolidasi' => 'Tidak tampak konsolidasi parenkim',
                'efusi_pleura' => 'Sudut kostofrenikus kanan & kiri tajam (tidak ada efusi)',
                'fibrosis_kalsifikasi' => 'Tidak tampak fibrosis/kalsifikasi bekas TBC',
                'milier' => 'Tidak tampak nodul milier',
            ],
            'kesimpulan_klinis' => 'Foto toraks dalam batas normal. Tidak tampak gambaran TBC aktif maupun bekas TBC.',
            'heatmap_zones' => [
                ['x' => 50, 'y' => 48, 'radius' => 28, 'severity' => 'normal', 'label' => 'Lapang Paru Bersih (Normal)'],
            ],
        ];
    }

    private function callGemini(string $prompt, ?string $base64Image = null, ?string $mimeType = null): ?string
    {
        $res = $this->callGeminiWithMeta($prompt, $base64Image, $mimeType);
        return $res['text'] ?? null;
    }

    private function callGeminiWithMeta(string $prompt, ?string $base64Image = null, ?string $mimeType = null): array
    {
        $apiKey = config('services.gemini.api_key');
        if (empty($apiKey)) {
            return [];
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

        $models = ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.0-flash'];
        foreach ($models as $model) {
            $attempts = $model === 'gemini-3.5-flash-lite' ? 3 : 1;
            for ($attempt = 1; $attempt <= $attempts; $attempt++) {
                try {
                    $payload = [
                        'contents' => [['parts' => $parts]],
                    ];
                    if ($base64Image) {
                        $payload['generationConfig'] = [
                            'responseMimeType' => 'application/json',
                        ];
                    }
                    $response = Http::withoutVerifying()->connectTimeout(5)->timeout(25)->post(
                        "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}",
                        $payload
                    );

                    if ($response->successful()) {
                        $text = $response->json('candidates.0.content.parts.0.text');
                        if (!empty($text)) {
                            $meta = $response->json('usageMetadata') ?? [];
                            return [
                                'text' => $text,
                                'model' => $model,
                                'usage' => [
                                    'prompt_tokens' => (int) ($meta['promptTokenCount'] ?? 0),
                                    'output_tokens' => (int) ($meta['candidatesTokenCount'] ?? 0),
                                    'total_tokens' => (int) ($meta['totalTokenCount'] ?? 0),
                                ],
                            ];
                        }
                    }

                    Log::warning('Gemini API non-success', [
                        'model' => $model,
                        'attempt' => $attempt,
                        'status' => $response->status(),
                        'body' => mb_substr($response->body(), 0, 500),
                    ]);

                    if (in_array($response->status(), [429, 500, 502, 503, 504], true) && $attempt < $attempts) {
                        usleep($attempt * 700_000);
                        continue;
                    }
                    break;
                } catch (\Throwable $e) {
                    Log::warning('Gemini API exception', [
                        'model' => $model,
                        'attempt' => $attempt,
                        'error' => $e->getMessage(),
                    ]);
                    if ($attempt < $attempts) {
                        usleep($attempt * 700_000);
                        continue;
                    }
                    break;
                }
            }
        }

        return [];
    }

    private function recordAndBuildAiUsage(array $geminiRes, ?string $engineUsed): array
    {
        $usage = $geminiRes['usage'] ?? ['prompt_tokens' => 0, 'output_tokens' => 0, 'total_tokens' => 0];
        $dateKey = 'tbc_ai_usage_' . date('Y-m-d');
        $daily = Cache::get($dateKey, ['scans' => 0, 'prompt_tokens' => 0, 'output_tokens' => 0, 'total_tokens' => 0]);
        $daily['scans'] = (int) ($daily['scans'] ?? 0) + 1;
        $daily['prompt_tokens'] = (int) ($daily['prompt_tokens'] ?? 0) + (int) ($usage['prompt_tokens'] ?? 0);
        $daily['output_tokens'] = (int) ($daily['output_tokens'] ?? 0) + (int) ($usage['output_tokens'] ?? 0);
        $daily['total_tokens'] = (int) ($daily['total_tokens'] ?? 0) + (int) ($usage['total_tokens'] ?? 0);
        Cache::put($dateKey, $daily, now()->endOfDay());

        return [
            'engine' => $engineUsed ?: 'medgemma2',
            'model' => $geminiRes['model'] ?? 'medgemma2',
            'prompt_tokens' => (int) ($usage['prompt_tokens'] ?? 0),
            'output_tokens' => (int) ($usage['output_tokens'] ?? 0),
            'total_tokens' => (int) ($usage['total_tokens'] ?? 0),
            'scans_today' => $daily['scans'],
            'total_tokens_today' => $daily['total_tokens'],
            'limits' => [
                'tier' => 'NUSA AI Vision',
                'rpm' => 15,
                'rpd' => 250,
                'cooldown_seconds' => 10,
                'max_image_mb' => 5,
            ],
        ];
    }

    private function callCnnGradCam(string $base64Image, string $mimeType): ?array
    {
        $cnnUrl = rtrim((string) config('services.cnn.gradcam_url', 'http://127.0.0.1:8002'), '/');
        $attempts = 2;

        for ($attempt = 1; $attempt <= $attempts; $attempt++) {
            try {
                // First attempt allows warm-up on cold-start; second attempt retries transient error.
                $timeout = $attempt === 1 ? 35 : 25;
                $res = Http::connectTimeout(5)->timeout($timeout)->post($cnnUrl . '/analyze', [
                    'image_base64' => $base64Image,
                    'image_mime' => $mimeType,
                ]);
                if ($res->successful()) {
                    $json = $res->json();
                    if (is_array($json) && !empty($json['gradcam_overlay_base64'])) {
                        return $json;
                    }
                }
                Log::warning('CNN Grad-CAM non-success', [
                    'attempt' => $attempt,
                    'status' => $res->status(),
                ]);
            } catch (\Throwable $e) {
                Log::info('CNN Grad-CAM attempt failed', [
                    'attempt' => $attempt,
                    'error' => $e->getMessage(),
                ]);
            }

            if ($attempt < $attempts) {
                usleep(800_000);
            }
        }

        return null;
    }
}
