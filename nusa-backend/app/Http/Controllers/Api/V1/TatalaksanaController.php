<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AggregateDiseaseStat;
use App\Models\TatalaksanaQueue;
use App\Services\AsikImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TatalaksanaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $search = trim((string) $request->query('search', ''));
        $cluster = $request->query('cluster');
        $examResult = trim((string) $request->query('exam_result', ''));
        $nikStatus = $request->query('nik_status');
        $dateRange = (string) $request->query('date_range', 'all');
        $serviceDate = trim((string) $request->query('service_date', ''));
        $perPage = min(max((int) $request->query('per_page', 50), 10), 200);

        $query = TatalaksanaQueue::query()
            ->orderByRaw('last_service_date IS NULL ASC')
            ->orderByDesc('last_service_date')
            ->orderByDesc('id');

        if ($serviceDate !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $serviceDate)) {
            $query->whereDate('last_service_date', $serviceDate);
        } elseif ($dateRange === 'today') {
            $query->whereDate('last_service_date', now()->toDateString());
        } elseif ($dateRange === '7d') {
            $query->whereDate('last_service_date', '>=', now()->subDays(7)->toDateString());
        } elseif ($dateRange === '30d') {
            $query->whereDate('last_service_date', '>=', now()->subDays(30)->toDateString());
        }

        if ($status && in_array($status, ['belum', 'selesai'], true)) {
            $query->where('status', $status);
        }

        if ($cluster && $cluster !== 'semua') {
            $query->where('cluster', $cluster);
        }

        if ($examResult !== '' && $examResult !== 'semua') {
            $query->where('exam_result', $examResult);
        }

        if ($nikStatus === 'has_nik') {
            $query->where('nik', '!=', 'Belum diketahui')->whereNotNull('nik')->where('nik', '!=', '');
        } elseif ($nikStatus === 'unknown_nik') {
            $query->where(function ($q) {
                $q->where('nik', 'Belum diketahui')->orWhereNull('nik')->orWhere('nik', '');
            });
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                  ->orWhere('nik', 'LIKE', "%{$search}%")
                  ->orWhere('village_name', 'LIKE', "%{$search}%")
                  ->orWhere('exam_result', 'LIKE', "%{$search}%");
            });
        }

        $paginated = $query->paginate($perPage);

        $categories = TatalaksanaQueue::select('exam_result', DB::raw('COUNT(*) as total'))
            ->groupBy('exam_result')
            ->orderByDesc('total')
            ->get();

        $totalAll = TatalaksanaQueue::count();
        $nikUnknown = TatalaksanaQueue::where(function ($q) {
            $q->where('nik', 'Belum diketahui')->orWhereNull('nik')->orWhere('nik', '');
        })->count();

        $latestServiceDate = TatalaksanaQueue::whereNotNull('last_service_date')->max('last_service_date');

        return response()->json([
            'summary' => [
                'total_all' => $totalAll,
                'total_belum' => TatalaksanaQueue::where('status', 'belum')->count(),
                'total_selesai' => TatalaksanaQueue::where('status', 'selesai')->count(),
                'nik_unknown' => $nikUnknown,
                'nik_known' => max(0, $totalAll - $nikUnknown),
                'latest_service_date' => $latestServiceDate ? substr((string) $latestServiceDate, 0, 10) : null,
            ],
            'categories' => $categories,
            'pagination' => [
                'current_page' => $paginated->currentPage(),
                'last_page' => $paginated->lastPage(),
                'per_page' => $paginated->perPage(),
                'total' => $paginated->total(),
            ],
            'data' => $paginated->items(),
        ]);
    }

    public function agregat(Request $request, AsikImportService $asikService): JsonResponse
    {
        $search = strtolower(trim((string) $request->query('search', '')));
        $villageFilter = strtolower(trim((string) $request->query('village', '')));

        $rows = AggregateDiseaseStat::with('village')
            ->where('year', 2026)
            ->get()
            ->map(function (AggregateDiseaseStat $s) {
                return [
                    'id' => $s->id,
                    'village_name' => $s->village?->name ?? '-',
                    'period' => $s->period,
                    'year' => $s->year,
                    'total_screened' => (int) $s->total_screened,
                    'dewasa_screened_dm' => (int) $s->dewasa_screened_dm,
                    'dewasa_dm_cases' => (int) $s->dewasa_dm_cases,
                    'dewasa_dm_history' => (int) $s->dewasa_dm_history,
                    'dewasa_screened_ht' => (int) $s->dewasa_screened_ht,
                    'dewasa_ht_cases' => (int) $s->dewasa_ht_cases,
                    'lansia_screened_dm' => (int) $s->lansia_screened_dm,
                    'lansia_dm_cases' => (int) $s->lansia_dm_cases,
                    'lansia_dm_history' => (int) $s->lansia_dm_history,
                    'lansia_screened_ht' => (int) $s->lansia_screened_ht,
                    'lansia_ht_cases' => (int) $s->lansia_ht_cases,
                    'total_dm_cases' => (int) $s->total_dm_cases,
                    'total_ht_cases' => (int) $s->total_ht_cases,
                    'updated_at' => $s->updated_at?->toIso8601String(),
                ];
            })
            ->filter(function ($r) use ($search, $villageFilter) {
                if ($villageFilter !== '' && $villageFilter !== 'semua' && strtolower($r['village_name']) !== $villageFilter) {
                    return false;
                }
                if ($search !== '' && !str_contains(strtolower($r['village_name']), $search)) {
                    return false;
                }
                return true;
            })
            ->sortBy('village_name')
            ->values();

        $totals = [
            'villages_count' => $rows->count(),
            'total_screened' => $rows->sum('total_screened'),
            'total_dm_cases' => $rows->sum('total_dm_cases'),
            'total_ht_cases' => $rows->sum('total_ht_cases'),
            'dewasa_dm_cases' => $rows->sum('dewasa_dm_cases'),
            'dewasa_ht_cases' => $rows->sum('dewasa_ht_cases'),
            'lansia_dm_cases' => $rows->sum('lansia_dm_cases'),
            'lansia_ht_cases' => $rows->sum('lansia_ht_cases'),
        ];

        $excelHistory = collect($asikService->getHistory())
            ->filter(fn ($h) => in_array($h['group'] ?? '', ['dewasa', 'lansia'], true))
            ->take(4)
            ->values();

        return response()->json([
            'totals' => $totals,
            'excel_sources' => $excelHistory,
            'data' => $rows,
        ]);
    }
}
