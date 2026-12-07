<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AggregateDiseaseStat;
use App\Models\Patient;
use App\Models\ScreeningRecord;
use App\Models\TatalaksanaQueue;
use App\Models\Village;
use App\Services\OcrMatchingService;
use App\Services\SatuSehatService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PatientController extends Controller
{
    public function scanMatch(
        Request $request,
        OcrMatchingService $matcher,
        SatuSehatService $satuSehat
    ): JsonResponse {
        $validated = $request->validate([
            'nik' => 'required|string|max:20',
            'name' => 'required|string|max:200',
            'birth_date' => 'nullable|date',
            'gender' => 'nullable|in:Laki-laki,Perempuan',
            'village_name' => 'nullable|string|max:100',
            'rt_rw' => 'nullable|string|max:20',
            'address_line' => 'nullable|string',
        ]);

        // 1. Match against ASIK Tatalaksana Queue (NIK exact first, then fuzzy name/birth/village)
        $queueMatch = $matcher->findBestQueueMatch(
            $validated['name'],
            $validated['birth_date'] ?? null,
            $validated['village_name'] ?? null,
            $validated['nik']
        );

        // 2. Pull patient IHS & status from SATUSEHAT
        $fhirData = $satuSehat->getPatientByNik($validated['nik']);

        // 3. Upsert local patient record
        $village = !empty($validated['village_name'])
            ? Village::where('name', 'LIKE', "%{$validated['village_name']}%")->first()
            : null;

        $patient = Patient::updateOrCreate(
            ['nik' => $validated['nik']],
            [
                'ihs_id' => $fhirData['ihs_id'],
                'name' => strtoupper($validated['name']),
                'birth_date' => $validated['birth_date'] ?? null,
                'gender' => $validated['gender'] ?? 'Laki-laki',
                'village_id' => $village?->id,
                'village_name' => $validated['village_name'] ?? $village?->name ?? 'Jiwan',
                'rt_rw' => $validated['rt_rw'] ?? null,
                'address_line' => $validated['address_line'] ?? null,
                'is_verified_ktp' => true,
            ]
        );

        if ($queueMatch && isset($queueMatch['queue'])) {
            $queueMatch['queue']->update([
                'patient_id' => $patient->id,
                'nik' => $patient->nik,
            ]);
        }

        $priorScreenings = ScreeningRecord::where('patient_id', $patient->id)
            ->orderByDesc('id')
            ->limit(5)
            ->get(['id', 'systolic', 'diastolic', 'blood_glucose_random', 'diagnosis_icd10', 'medical_action', 'created_at']);

        return response()->json([
            'patient' => $patient,
            'queue_match' => $queueMatch,
            'prior_screenings' => $priorScreenings,
            'satusehat' => $fhirData,
        ]);
    }

    public function saveScreening(Request $request, SatuSehatService $satuSehat): JsonResponse
    {
        $validated = $request->validate([
            'nik' => 'required|string|max:20',
            'name' => 'required|string|max:200',
            'birth_date' => 'nullable|date',
            'gender' => 'nullable|in:Laki-laki,Perempuan',
            'village_name' => 'nullable|string|max:100',
            'rt_rw' => 'nullable|string|max:20',
            'address_line' => 'nullable|string',
            'systolic' => 'nullable|integer|min:50|max:300',
            'diastolic' => 'nullable|integer|min:30|max:200',
            'blood_glucose_random' => 'nullable|integer|min:20|max:1000',
            'diagnosis_icd10' => 'nullable|string|max:255',
            'medical_action' => 'nullable|string',
            'queue_id' => 'nullable|integer',
        ]);

        $village = !empty($validated['village_name'])
            ? Village::where('name', 'LIKE', "%{$validated['village_name']}%")->first()
            : null;

        $patient = Patient::updateOrCreate(
            ['nik' => $validated['nik']],
            [
                'name' => strtoupper($validated['name']),
                'birth_date' => $validated['birth_date'] ?? null,
                'gender' => $validated['gender'] ?? 'Laki-laki',
                'village_id' => $village?->id,
                'village_name' => $validated['village_name'] ?? $village?->name ?? 'Jiwan',
                'rt_rw' => $validated['rt_rw'] ?? null,
                'address_line' => $validated['address_line'] ?? null,
                'is_verified_ktp' => true,
            ]
        );

        $screening = ScreeningRecord::create([
            'patient_id' => $patient->id,
            'systolic' => $validated['systolic'] ?? null,
            'diastolic' => $validated['diastolic'] ?? null,
            'blood_glucose_random' => $validated['blood_glucose_random'] ?? null,
            'diagnosis_icd10' => $validated['diagnosis_icd10'] ?? null,
            'medical_action' => $validated['medical_action'] ?? null,
            'checked_at' => now(),
        ]);

        if (!empty($validated['queue_id'])) {
            TatalaksanaQueue::where('id', $validated['queue_id'])->update([
                'status' => 'selesai',
                'patient_id' => $patient->id,
                'nik' => $patient->nik,
            ]);
        }

        // Automatically update village GIS & Dashboard aggregate counts immediately
        if ($village) {
            $stat = AggregateDiseaseStat::firstOrCreate(
                ['village_id' => $village->id, 'year' => 2026],
                ['period' => 'Januari-November']
            );

            $isDm = ($screening->blood_glucose_random !== null && $screening->blood_glucose_random >= 200)
                || str_contains(strtoupper($screening->diagnosis_icd10 ?? ''), 'E11');
            $isHt = ($screening->systolic !== null && $screening->systolic >= 140)
                || ($screening->diastolic !== null && $screening->diastolic >= 90)
                || str_contains(strtoupper($screening->diagnosis_icd10 ?? ''), 'I10');

            $stat->increment('total_screened');
            $stat->increment('dewasa_screened_dm');
            $stat->increment('dewasa_screened_ht');

            if ($isDm) {
                $stat->increment('dewasa_dm_cases');
                $stat->increment('total_dm_cases');
            }
            if ($isHt) {
                $stat->increment('dewasa_ht_cases');
                $stat->increment('total_ht_cases');
            }
        }

        $syncResult = $satuSehat->pushScreeningBundle($patient, $screening);

        return response()->json([
            'message' => 'Rekam medis tersimpan & otomatis tersinkronisasi ke SATUSEHAT.',
            'patient' => $patient,
            'screening' => $screening->fresh(),
            'satusehat_sync' => $syncResult,
        ], 201);
    }

    public function deleteScreening(int $id): JsonResponse
    {
        $record = ScreeningRecord::find($id);
        if (!$record) {
            return response()->json(['message' => 'Riwayat skrining tidak ditemukan.'], 404);
        }
        $record->delete();

        return response()->json([
            'message' => 'Riwayat skrining uji coba/beta berhasil dihapus dari database.',
        ]);
    }
}
