<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\TatalaksanaQueue;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TatalaksanaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $search = $request->query('search');
        $cluster = $request->query('cluster');

        $query = TatalaksanaQueue::query()->orderByDesc('id');

        if ($status && in_array($status, ['belum', 'selesai'])) {
            $query->where('status', $status);
        }

        if ($cluster && $cluster !== 'semua') {
            $query->where('cluster', $cluster);
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                  ->orWhere('nik', 'LIKE', "%{$search}%")
                  ->orWhere('village_name', 'LIKE', "%{$search}%")
                  ->orWhere('exam_result', 'LIKE', "%{$search}%");
            });
        }

        $items = $query->limit(50)->get();

        return response()->json([
            'summary' => [
                'total_belum' => TatalaksanaQueue::where('status', 'belum')->count(),
                'total_selesai' => TatalaksanaQueue::where('status', 'selesai')->count(),
                'nik_unknown' => TatalaksanaQueue::where('nik', 'Belum diketahui')->count(),
            ],
            'data' => $items,
        ]);
    }
}
