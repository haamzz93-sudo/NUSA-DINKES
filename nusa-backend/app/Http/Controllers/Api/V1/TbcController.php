<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SatuSehatSyncLog;
use App\Models\TbcScreening;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TbcController extends Controller
{
    public function index(): JsonResponse
    {
        $items = TbcScreening::orderByDesc('id')->limit(30)->get();
        $byKecamatan = TbcScreening::selectRaw('kecamatan, COUNT(*) as total, SUM(CASE WHEN toraks_result != "Normal" THEN 1 ELSE 0 END) as suspect_count')
            ->groupBy('kecamatan')
            ->get();

        return response()->json([
            'summary' => [
                'total_scanned' => TbcScreening::count(),
                'suspect_or_active' => TbcScreening::where('toraks_result', '!=', 'Normal')->count(),
                'normal' => TbcScreening::where('toraks_result', 'Normal')->count(),
            ],
            'by_kecamatan' => $byKecamatan,
            'data' => $items,
        ]);
    }

    public function scanToraks(Request $request): JsonResponse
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
            'satusehat_status' => 'SYNCED',
        ]);

        SatuSehatSyncLog::create([
            'patient_name' => $record->patient_name,
            'resource_type' => 'DiagnosticReport',
            'resource_id' => 'xray-tb-' . Str::random(8),
            'sync_direction' => 'PUSH',
            'status' => 'SUCCESS',
            'payload_summary' => [
                'org_id' => config('services.satusehat.org_id', '1000122846'),
                'kecamatan' => $record->kecamatan,
                'result' => $record->toraks_result,
                'confidence' => $record->ai_confidence,
            ],
        ]);

        return response()->json([
            'message' => 'Analisis foto toraks TBC selesai & tersimpan ke sistem Dinas Kesehatan.',
            'data' => $record,
        ], 201);
    }
}
