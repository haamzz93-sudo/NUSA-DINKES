<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SatuSehatSyncLog;
use App\Services\SatuSehatService;
use Illuminate\Http\JsonResponse;

class SatuSehatController extends Controller
{
    public function status(SatuSehatService $satuSehat): JsonResponse
    {
        $logs = SatuSehatSyncLog::orderByDesc('id')->limit(25)->get();
        $configured = $satuSehat->isConfigured();

        return response()->json([
            'connection' => [
                'faskes' => 'Puskesmas Jiwan',
                'ihs_org_id' => config('services.satusehat.org_id', '1000122846'),
                'configured' => $configured,
                'mode' => $configured ? 'LIVE_FHIR' : 'UNCONFIGURED',
                'fhir_base_url' => config('services.satusehat.fhir_url', 'https://api-satusehat.kemkes.go.id/fhir-r4/v1'),
            ],
            'metrics' => [
                'total_synced' => SatuSehatSyncLog::where('status', 'SUCCESS')->count(),
                'failed_count' => SatuSehatSyncLog::where('status', 'FAILED')->count(),
                'pull_count' => SatuSehatSyncLog::where('sync_direction', 'PULL')->count(),
                'push_count' => SatuSehatSyncLog::where('sync_direction', 'PUSH')->count(),
            ],
            'logs' => $logs,
        ]);
    }

    public function syncNow(SatuSehatService $satuSehat): JsonResponse
    {
        $result = $satuSehat->pullRecentObservations();

        if (!($result['ok'] ?? false)) {
            return response()->json([
                'message' => 'Gagal menarik data dari SATUSEHAT Kemenkes.',
                'result' => $result,
            ], ($result['mode'] ?? '') === 'UNCONFIGURED' ? 422 : 502);
        }

        return response()->json([
            'message' => 'Sinkronisasi delta SATUSEHAT LIVE_FHIR berhasil.',
            'result' => $result,
        ]);
    }
}
