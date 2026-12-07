<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\MedGemmaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MedGemmaController extends Controller
{
    public function status(MedGemmaService $medGemma): JsonResponse
    {
        return response()->json($medGemma->getStatus());
    }

    public function logs(MedGemmaService $medGemma): JsonResponse
    {
        return response()->json([
            'logs' => $medGemma->getAgentLogs(),
        ]);
    }

    public function analyze(Request $request, MedGemmaService $medGemma): JsonResponse
    {
        @set_time_limit(180);

        $validated = $request->validate([
            'prompt' => 'required|string|max:4000',
            'image' => 'nullable|image|max:10240',
        ]);

        $imageBase64 = null;
        $imageMime = 'image/jpeg';

        if ($request->hasFile('image')) {
            $file = $request->file('image');
            $imageMime = $file->getMimeType() ?: 'image/jpeg';
            $imageBase64 = base64_encode(file_get_contents($file->getRealPath()));
        }

        $actor = $request->attributes->get('nusa_user');
        $actorName = $actor?->name;

        $result = $medGemma->runClinicalAgent($validated['prompt'], $imageBase64, $imageMime, $actorName);

        if (!($result['ok'] ?? false)) {
            return response()->json([
                'message' => 'MedGemma 2 belum dapat diakses.',
                'result' => $result,
            ], ($result['http_status'] ?? null) === null ? 422 : 502);
        }

        return response()->json([
            'message' => 'Analisis MedGemma 2 selesai.',
            'result' => $result,
        ]);
    }

    public function triageQuestions(Request $request, MedGemmaService $medGemma): JsonResponse
    {
        @set_time_limit(180);

        $validated = $request->validate([
            'nik' => 'nullable|string|max:20',
            'name' => 'required|string|max:200',
            'village_name' => 'nullable|string|max:100',
            'prior_finding' => 'nullable|string|max:1000',
            'prior_date' => 'nullable|string|max:100',
            'prior_conditions' => 'nullable|array',
        ]);

        $actor = $request->attributes->get('nusa_user');
        $result = $medGemma->generateTriageQuestions($validated, $actor?->name);

        return response()->json([
            'message' => 'Pertanyaan Smart-Triage MedGemma 2 siap.',
            'result' => $result,
        ]);
    }
}
