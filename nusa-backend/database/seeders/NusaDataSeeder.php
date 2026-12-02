<?php

namespace Database\Seeders;

use App\Models\AggregateDiseaseStat;
use App\Models\SatuSehatSyncLog;
use App\Models\TatalaksanaQueue;
use App\Models\TbcScreening;
use App\Models\User;
use App\Models\Village;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class NusaDataSeeder extends Seeder
{
    public function run(): void
    {
        $geojsonPath = base_path('../nusa-frontend/public/data/jiwan_health_geojson.json');

        if (file_exists($geojsonPath)) {
            $json = json_decode(file_get_contents($geojsonPath), true);
            foreach ($json['features'] ?? [] as $feature) {
                $props = $feature['properties'];
                $coords = $feature['geometry']['coordinates'][0] ?? [];

                $village = Village::updateOrCreate(
                    ['name' => $props['name']],
                    [
                        'district' => 'Jiwan',
                        'regency' => 'Kab. Madiun',
                        'province' => 'Jawa Timur',
                        'center_lat' => $props['lat'],
                        'center_lng' => $props['lng'],
                        'geojson_boundary' => $coords,
                    ]
                );

                AggregateDiseaseStat::updateOrCreate(
                    ['village_id' => $village->id, 'year' => 2026],
                    [
                        'period' => 'Januari-November',
                        'dewasa_screened_dm' => $props['dewasa_screened_dm'] ?? 0,
                        'dewasa_dm_cases' => $props['dewasa_dm_cases'] ?? 0,
                        'dewasa_dm_history' => $props['dewasa_dm_history'] ?? 0,
                        'dewasa_screened_ht' => $props['dewasa_screened_ht'] ?? 0,
                        'dewasa_ht_cases' => $props['dewasa_ht_cases'] ?? 0,
                        'lansia_screened_dm' => $props['lansia_screened_dm'] ?? 0,
                        'lansia_dm_cases' => $props['lansia_dm_cases'] ?? 0,
                        'lansia_dm_history' => $props['lansia_dm_history'] ?? 0,
                        'lansia_screened_ht' => $props['lansia_screened_ht'] ?? 0,
                        'lansia_ht_cases' => $props['lansia_ht_cases'] ?? 0,
                        'total_dm_cases' => $props['total_dm_cases'] ?? 0,
                        'total_ht_cases' => $props['total_ht_cases'] ?? 0,
                        'total_screened' => $props['total_screened'] ?? 0,
                    ]
                );
            }
        }

        // Seed initial Tatalaksana Queue (matching ASIK screenshot records)
        $queues = [
            [
                'nik' => 'Belum diketahui',
                'name' => 'HERLI BAYU SUBEKTI',
                'birth_date' => '1992-10-03',
                'gender' => 'Laki-laki',
                'village_name' => 'Jiwan',
                'last_service_date' => '2026-09-21',
                'exam_result' => 'Tingkat Aktivitas Fisik & Hipertensi Derajat 1',
                'cluster' => 'Klaster 3 PTM',
                'status' => 'belum',
            ],
            [
                'nik' => 'Belum diketahui',
                'name' => 'IVAN PANDU RAHARJO',
                'birth_date' => '1992-10-11',
                'gender' => 'Laki-laki',
                'village_name' => 'Sambirejo',
                'last_service_date' => '2026-09-21',
                'exam_result' => 'Tingkat Aktivitas Fisik Kurang & Evaluasi GDS',
                'cluster' => 'Klaster 3 PTM',
                'status' => 'belum',
            ],
            [
                'nik' => 'Belum diketahui',
                'name' => 'JOHAN PUTRA PRATAMA',
                'birth_date' => '1992-07-13',
                'gender' => 'Laki-laki',
                'village_name' => 'Bukur',
                'last_service_date' => '2026-09-21',
                'exam_result' => 'Tingkat Aktivitas Fisik & Dislipidemia',
                'cluster' => 'Klaster 3 PTM',
                'status' => 'belum',
            ],
            [
                'nik' => 'Belum diketahui',
                'name' => 'SYAMIL SABILILLAH',
                'birth_date' => '2002-07-03',
                'gender' => 'Laki-laki',
                'village_name' => 'Sukolilo',
                'last_service_date' => '2026-09-22',
                'exam_result' => 'Tingkat Aktivitas Fisik',
                'cluster' => 'Klaster 3 PTM',
                'status' => 'belum',
            ],
            [
                'nik' => 'Belum diketahui',
                'name' => 'SITI NURHALIZA',
                'birth_date' => '1978-05-14',
                'gender' => 'Perempuan',
                'village_name' => 'Sambirejo',
                'last_service_date' => '2026-10-05',
                'exam_result' => 'Gula Darah Akhir (Diabetes) & Obesitas',
                'cluster' => 'Klaster 3 PTM',
                'status' => 'belum',
            ],
            [
                'nik' => '3519081408650004',
                'name' => 'SUMARNO',
                'birth_date' => '1965-08-14',
                'gender' => 'Laki-laki',
                'village_name' => 'Kincang Wetan',
                'last_service_date' => '2026-10-12',
                'exam_result' => 'Hipertensi Terkontrol & Profil Lipid',
                'cluster' => 'Klaster 3 Lansia',
                'status' => 'selesai',
            ],
        ];

        foreach ($queues as $q) {
            TatalaksanaQueue::firstOrCreate(
                ['name' => $q['name'], 'birth_date' => $q['birth_date']],
                $q
            );
        }

        if (SatuSehatSyncLog::count() === 0) {
            SatuSehatSyncLog::create([
                'patient_name' => 'SUMARNO',
                'resource_type' => 'Observation',
                'resource_id' => 'obs-jiwan-initial-001',
                'sync_direction' => 'PUSH',
                'status' => 'SUCCESS',
                'payload_summary' => ['org_id' => '1000122846', 'systolic' => 135, 'diastolic' => 85, 'gds' => 118],
            ]);
        }

        if (TbcScreening::count() === 0) {
            $tbcSamples = [
                [
                    'nik' => '3519081205800001',
                    'patient_name' => 'BUDI SANTOSO',
                    'age' => 46,
                    'kecamatan' => 'Jiwan',
                    'desa' => 'Sambirejo',
                    'batuk_2_minggu' => true,
                    'demam_keringat_malam' => true,
                    'berat_badan_turun' => true,
                    'toraks_result' => 'Indikasi TB Paru Aktif',
                    'ai_confidence' => 91,
                    'findings_json' => ['Infiltrat apeks paru kanan', 'Kavitas dini berdinding tipis'],
                    'recommendation' => 'Rujuk TCM GeneXpert & OAT kategori 1.',
                ],
                [
                    'nik' => '3519022104750002',
                    'patient_name' => 'SUWARNO',
                    'age' => 51,
                    'kecamatan' => 'Dolopo',
                    'desa' => 'Dolopo',
                    'batuk_2_minggu' => true,
                    'demam_keringat_malam' => false,
                    'berat_badan_turun' => false,
                    'toraks_result' => 'Suspek TB Paru (Perlu Konfirmasi)',
                    'ai_confidence' => 78,
                    'findings_json' => ['Bercak infiltrat minimal lapang atas paru'],
                    'recommendation' => 'Lakukan tes dahak TCM di Puskesmas.',
                ],
                [
                    'nik' => '3519110908900003',
                    'patient_name' => 'RATNA DEWI',
                    'age' => 36,
                    'kecamatan' => 'Mejayan',
                    'desa' => 'Mejayan',
                    'batuk_2_minggu' => false,
                    'demam_keringat_malam' => false,
                    'berat_badan_turun' => false,
                    'toraks_result' => 'Normal',
                    'ai_confidence' => 96,
                    'findings_json' => ['Lapang paru bersih, cor dan sinus normal'],
                    'recommendation' => 'Tidak ditemukan indikasi TB Paru.',
                ],
            ];
            foreach ($tbcSamples as $t) {
                TbcScreening::create($t);
            }
        }

        // Seed Admin & Nakes Accounts
        User::updateOrCreate(
            ['email' => 'admin@dinkes.madiun.go.id'],
            [
                'name' => 'Administrator Dinas Kesehatan',
                'password' => Hash::make('password123'),
                'role' => 'admin',
                'nik' => '3519000000000001',
                'jabatan' => 'Admin Sistem & Integrasi',
                'faskes' => 'Dinas Kesehatan Kab. Madiun',
            ]
        );

        User::updateOrCreate(
            ['email' => 'novirosi1989@gmail.com'],
            [
                'name' => 'Novi Rosiana Dewi, Amd.Kep',
                'password' => Hash::make('password123'),
                'role' => 'nakes',
                'nik' => '3577024511890001',
                'jabatan' => 'Perawat Mahir',
                'faskes' => 'Puskesmas Jiwan',
            ]
        );

        User::updateOrCreate(
            ['email' => 'kemenkes@kemkes.go.id'],
            [
                'name' => 'Tim Monev Kemenkes RI',
                'password' => Hash::make('password123'),
                'role' => 'kemenkes',
                'nik' => '3171000000000001',
                'jabatan' => 'Verifikator Program Nasional',
                'faskes' => 'Kementerian Kesehatan RI',
            ]
        );
    }
}
