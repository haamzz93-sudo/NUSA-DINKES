<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Village;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GisController extends Controller
{
    public function jiwanChoropleth(Request $request): JsonResponse
    {
        $indicator = $request->query('indicator', 'diabetes');
        $villages = Village::with(['stats' => function ($q) {
            $q->where('year', 2026);
        }])->get();

        $features = [];

        foreach ($villages as $v) {
            $stat = $v->stats->first();
            $properties = [
                'village_id' => $v->id,
                'name' => $v->name,
                'lat' => $v->center_lat,
                'lng' => $v->center_lng,
                'dewasa_screened_dm' => $stat?->dewasa_screened_dm ?? 0,
                'dewasa_dm_cases' => $stat?->dewasa_dm_cases ?? 0,
                'dewasa_dm_history' => $stat?->dewasa_dm_history ?? 0,
                'dewasa_screened_ht' => $stat?->dewasa_screened_ht ?? 0,
                'dewasa_ht_cases' => $stat?->dewasa_ht_cases ?? 0,
                'lansia_screened_dm' => $stat?->lansia_screened_dm ?? 0,
                'lansia_dm_cases' => $stat?->lansia_dm_cases ?? 0,
                'lansia_dm_history' => $stat?->lansia_dm_history ?? 0,
                'lansia_screened_ht' => $stat?->lansia_screened_ht ?? 0,
                'lansia_ht_cases' => $stat?->lansia_ht_cases ?? 0,
                'total_dm_cases' => $stat?->total_dm_cases ?? 0,
                'total_ht_cases' => $stat?->total_ht_cases ?? 0,
                'total_screened' => $stat?->total_screened ?? 0,
            ];

            $features[] = [
                'type' => 'Feature',
                'properties' => $properties,
                'geometry' => [
                    'type' => 'Polygon',
                    'coordinates' => [$v->geojson_boundary ?? []],
                ],
            ];
        }

        return response()->json([
            'type' => 'FeatureCollection',
            'metadata' => [
                'indicator' => $indicator,
                'faskes' => 'Puskesmas Jiwan',
                'ihs_org_id' => config('services.satusehat.org_id', '1000122846'),
                'regency' => 'Kab. Madiun',
                'updated_at' => now()->toDateString(),
            ],
            'features' => $features,
        ]);
    }
}
