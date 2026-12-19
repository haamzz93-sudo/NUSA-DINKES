<?php

namespace App\Services;

use App\Models\Patient;
use App\Models\SatuSehatSyncLog;
use App\Models\ScreeningRecord;
use App\Models\TbcScreening;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class SatuSehatService
{
    protected string $authUrl;
    protected string $fhirUrl;
    protected string $orgId;
    protected ?string $clientId;
    protected ?string $clientSecret;

    public function __construct()
    {
        $this->authUrl = rtrim((string) config('services.satusehat.auth_url', 'https://api-satusehat.kemkes.go.id/oauth2/v1'), '/');
        $this->fhirUrl = rtrim((string) config('services.satusehat.fhir_url', 'https://api-satusehat.kemkes.go.id/fhir-r4/v1'), '/');
        $this->orgId = (string) config('services.satusehat.org_id', '1000122846');
        $this->clientId = config('services.satusehat.client_id');
        $this->clientSecret = config('services.satusehat.client_secret');
    }

    public function isConfigured(): bool
    {
        return !empty($this->clientId) && !empty($this->clientSecret);
    }

    /**
     * Request OAuth2 access token from SATUSEHAT Kemenkes with full HTTP metadata.
     *
     * @return array{token: ?string, http_status: ?int, error: ?string, endpoint: string}
     */
    public function getAccessTokenWithMeta(): array
    {
        $endpoint = "{$this->authUrl}/accesstoken?grant_type=client_credentials";

        if (!$this->isConfigured()) {
            return [
                'token' => null,
                'http_status' => null,
                'error' => 'SATUSEHAT_CLIENT_ID dan SATUSEHAT_CLIENT_SECRET belum diisi di .env Laravel (atau panel Admin).',
                'endpoint' => $endpoint,
            ];
        }

        $cached = Cache::get('satusehat_access_token');
        if (is_string($cached) && $cached !== '') {
            return [
                'token' => $cached,
                'http_status' => 200,
                'error' => null,
                'endpoint' => $endpoint,
            ];
        }

        try {
            $response = Http::timeout(15)->asForm()->post($endpoint, [
                'client_id' => $this->clientId,
                'client_secret' => $this->clientSecret,
            ]);

            if ($response->successful() && $response->json('access_token')) {
                $token = (string) $response->json('access_token');
                $expiresIn = max(60, (int) $response->json('expires_in', 3500) - 100);
                Cache::put('satusehat_access_token', $token, $expiresIn);

                return [
                    'token' => $token,
                    'http_status' => $response->status(),
                    'error' => null,
                    'endpoint' => $endpoint,
                ];
            }

            return [
                'token' => null,
                'http_status' => $response->status(),
                'error' => $response->body() ?: 'Gagal mendapatkan OAuth2 access_token dari SATUSEHAT.',
                'endpoint' => $endpoint,
            ];
        } catch (\Throwable $e) {
            return [
                'token' => null,
                'http_status' => 0,
                'error' => $e->getMessage(),
                'endpoint' => $endpoint,
            ];
        }
    }

    public function getAccessToken(): ?string
    {
        return $this->getAccessTokenWithMeta()['token'];
    }

    public function getPatientByNik(string $nik): array
    {
        $endpoint = "{$this->fhirUrl}/Patient";
        $auth = $this->getAccessTokenWithMeta();

        if (!$auth['token']) {
            SatuSehatSyncLog::create([
                'resource_type' => 'Patient',
                'resource_id' => 'unconfigured-' . substr(preg_replace('/\D/', '', $nik), -6),
                'sync_direction' => 'PULL',
                'status' => 'FAILED',
                'payload_summary' => [
                    'nik' => $nik,
                    'endpoint' => $endpoint,
                    'http_status' => $auth['http_status'],
                    'error' => $auth['error'],
                    'mode' => $this->isConfigured() ? 'AUTH_FAILED' : 'UNCONFIGURED',
                ],
            ]);

            return [
                'ok' => false,
                'source' => $this->isConfigured() ? 'AUTH_FAILED' : 'UNCONFIGURED',
                'ihs_id' => null,
                'http_status' => $auth['http_status'],
                'error' => $auth['error'],
                'resource' => null,
            ];
        }

        try {
            $response = Http::timeout(15)
                ->withToken($auth['token'])
                ->get($endpoint, [
                    'identifier' => "https://fhir.kemkes.go.id/id/nik|{$nik}",
                ]);

            if ($response->successful()) {
                $resource = $response->json('entry.0.resource');
                $ihsId = $resource['id'] ?? null;
                $conditions = [];
                $observations = [];

                if ($ihsId) {
                    try {
                        $condRes = Http::timeout(10)->withToken($auth['token'])->get("{$this->fhirUrl}/Condition", [
                            'subject' => "Patient/{$ihsId}",
                            '_count' => 10,
                        ]);
                        if ($condRes->successful()) {
                            foreach ($condRes->json('entry') ?? [] as $entry) {
                                $c = $entry['resource'] ?? [];
                                $coding = $c['code']['coding'][0] ?? [];
                                $conditions[] = [
                                    'id' => $c['id'] ?? null,
                                    'code' => $coding['code'] ?? null,
                                    'display' => $coding['display'] ?? ($c['code']['text'] ?? null),
                                    'recordedDate' => $c['recordedDate'] ?? null,
                                ];
                            }
                        }

                        $obsRes = Http::timeout(10)->withToken($auth['token'])->get("{$this->fhirUrl}/Observation", [
                            'subject' => "Patient/{$ihsId}",
                            '_count' => 10,
                        ]);
                        if ($obsRes->successful()) {
                            foreach ($obsRes->json('entry') ?? [] as $entry) {
                                $o = $entry['resource'] ?? [];
                                $coding = $o['code']['coding'][0] ?? [];
                                $observations[] = [
                                    'id' => $o['id'] ?? null,
                                    'display' => $coding['display'] ?? ($o['code']['text'] ?? null),
                                    'value' => $o['valueQuantity']['value'] ?? ($o['valueString'] ?? null),
                                    'unit' => $o['valueQuantity']['unit'] ?? null,
                                    'effectiveDateTime' => $o['effectiveDateTime'] ?? null,
                                ];
                            }
                        }
                    } catch (\Throwable $e) {
                        // Keep patient lookup successful even if secondary Condition/Observation pull fails
                    }
                }

                SatuSehatSyncLog::create([
                    'patient_name' => $resource['name'][0]['text'] ?? null,
                    'resource_type' => 'Patient',
                    'resource_id' => $ihsId ?? 'not-found-' . now()->format('His'),
                    'sync_direction' => 'PULL',
                    'status' => $ihsId ? 'SUCCESS' : 'NOT_FOUND',
                    'payload_summary' => [
                        'nik' => $nik,
                        'endpoint' => $endpoint,
                        'http_status' => $response->status(),
                        'conditions_count' => count($conditions),
                        'observations_count' => count($observations),
                        'mode' => 'LIVE_FHIR',
                    ],
                ]);

                return [
                    'ok' => true,
                    'source' => 'LIVE_FHIR',
                    'ihs_id' => $ihsId,
                    'http_status' => $response->status(),
                    'resource' => $resource,
                    'conditions' => $conditions,
                    'observations' => $observations,
                ];
            }

            SatuSehatSyncLog::create([
                'resource_type' => 'Patient',
                'resource_id' => 'http-' . $response->status() . '-' . now()->format('His'),
                'sync_direction' => 'PULL',
                'status' => 'FAILED',
                'payload_summary' => [
                    'nik' => $nik,
                    'endpoint' => $endpoint,
                    'http_status' => $response->status(),
                    'error' => mb_substr($response->body(), 0, 300),
                    'mode' => 'LIVE_FHIR',
                ],
            ]);

            return [
                'ok' => false,
                'source' => 'LIVE_FHIR',
                'ihs_id' => null,
                'http_status' => $response->status(),
                'error' => $response->body(),
                'resource' => null,
            ];
        } catch (\Throwable $e) {
            return [
                'ok' => false,
                'source' => 'LIVE_FHIR',
                'ihs_id' => null,
                'http_status' => 0,
                'error' => $e->getMessage(),
                'resource' => null,
            ];
        }
    }

    public function pushScreeningBundle(Patient $patient, ScreeningRecord $screening): array
    {
        $obsEndpoint = "{$this->fhirUrl}/Observation";
        $condEndpoint = "{$this->fhirUrl}/Condition";
        $auth = $this->getAccessTokenWithMeta();

        if (!$auth['token']) {
            SatuSehatSyncLog::create([
                'patient_id' => $patient->id,
                'patient_name' => $patient->name,
                'resource_type' => 'Observation',
                'resource_id' => 'unconfigured-' . now()->format('His'),
                'sync_direction' => 'PUSH',
                'status' => 'FAILED',
                'payload_summary' => [
                    'org_id' => $this->orgId,
                    'endpoint' => $obsEndpoint,
                    'http_status' => $auth['http_status'],
                    'error' => $auth['error'],
                    'mode' => $this->isConfigured() ? 'AUTH_FAILED' : 'UNCONFIGURED',
                ],
            ]);

            return [
                'ok' => false,
                'observation_id' => null,
                'condition_id' => null,
                'mode' => $this->isConfigured() ? 'AUTH_FAILED' : 'UNCONFIGURED',
                'http_status' => $auth['http_status'],
                'error' => $auth['error'],
            ];
        }

        $resolvedIhsId = $patient->ihs_id ?: $patient->satusehat_ihs_id;
        $patientRef = $resolvedIhsId ? "Patient/{$resolvedIhsId}" : null;
        $obsId = null;
        $condId = null;
        $obsStatus = 0;

        if ($patientRef) {
            $obsPayload = [
                'resourceType' => 'Observation',
                'status' => 'final',
                'category' => [[
                    'coding' => [[
                        'system' => 'http://terminology.hl7.org/CodeSystem/observation-category',
                        'code' => 'vital-signs',
                        'display' => 'Vital Signs',
                    ]],
                ]],
                'code' => [
                    'coding' => [[
                        'system' => 'http://loinc.org',
                        'code' => '8480-6',
                        'display' => 'Systolic blood pressure',
                    ]],
                ],
                'subject' => ['reference' => $patientRef],
                'effectiveDateTime' => now()->toIso8601String(),
                'valueQuantity' => [
                    'value' => (float) ($screening->systolic ?? 120),
                    'unit' => 'mmHg',
                    'system' => 'http://unitsofmeasure.org',
                    'code' => 'mm[Hg]',
                ],
            ];

            $obsRes = Http::timeout(15)->withToken($auth['token'])->post($obsEndpoint, $obsPayload);
            $obsStatus = $obsRes->status();
            $obsId = $obsRes->successful() ? ($obsRes->json('id') ?? null) : null;

            if ($obsId) {
                $screening->update(['satusehat_observation_id' => $obsId]);
            }

            SatuSehatSyncLog::create([
                'patient_id' => $patient->id,
                'patient_name' => $patient->name,
                'resource_type' => 'Observation',
                'resource_id' => $obsId ?? 'http-' . $obsStatus . '-' . now()->format('His'),
                'sync_direction' => 'PUSH',
                'status' => $obsId ? 'SUCCESS' : 'FAILED',
                'payload_summary' => [
                    'org_id' => $this->orgId,
                    'endpoint' => $obsEndpoint,
                    'http_status' => $obsStatus,
                    'systolic' => $screening->systolic,
                    'diastolic' => $screening->diastolic,
                    'gds' => $screening->blood_glucose_random,
                    'error' => $obsId ? null : mb_substr($obsRes->body(), 0, 300),
                    'mode' => 'LIVE_FHIR',
                ],
            ]);

            if (!empty($screening->diagnosis_icd10)) {
                $condPayload = [
                    'resourceType' => 'Condition',
                    'clinicalStatus' => [
                        'coding' => [[
                            'system' => 'http://terminology.hl7.org/CodeSystem/condition-clinical',
                            'code' => 'active',
                        ]],
                    ],
                    'code' => [
                        'coding' => [[
                            'system' => 'http://hl7.org/fhir/sid/icd-10',
                            'code' => $screening->diagnosis_icd10,
                        ]],
                    ],
                    'subject' => ['reference' => $patientRef],
                ];

                $condRes = Http::timeout(15)->withToken($auth['token'])->post($condEndpoint, $condPayload);
                $condId = $condRes->successful() ? ($condRes->json('id') ?? null) : null;
                if ($condId) {
                    $screening->update(['satusehat_condition_id' => $condId]);
                }

                SatuSehatSyncLog::create([
                    'patient_id' => $patient->id,
                    'patient_name' => $patient->name,
                    'resource_type' => 'Condition',
                    'resource_id' => $condId ?? 'http-' . $condRes->status() . '-' . now()->format('His'),
                    'sync_direction' => 'PUSH',
                    'status' => $condId ? 'SUCCESS' : 'FAILED',
                    'payload_summary' => [
                        'org_id' => $this->orgId,
                        'endpoint' => $condEndpoint,
                        'http_status' => $condRes->status(),
                        'icd10' => $screening->diagnosis_icd10,
                        'error' => $condId ? null : mb_substr($condRes->body(), 0, 300),
                        'mode' => 'LIVE_FHIR',
                    ],
                ]);
            }
        } else {
            SatuSehatSyncLog::create([
                'patient_id' => $patient->id,
                'patient_name' => $patient->name,
                'resource_type' => 'Observation',
                'resource_id' => 'missing-ihs-' . now()->format('His'),
                'sync_direction' => 'PUSH',
                'status' => 'FAILED',
                'payload_summary' => [
                    'org_id' => $this->orgId,
                    'endpoint' => $obsEndpoint,
                    'error' => 'Pasien belum memiliki IHS ID SATUSEHAT (satusehat_ihs_id kosong).',
                    'mode' => 'LIVE_FHIR',
                ],
            ]);
        }

        return [
            'ok' => $obsId !== null,
            'observation_id' => $obsId,
            'condition_id' => $condId,
            'http_status' => $obsStatus,
            'mode' => 'LIVE_FHIR',
        ];
    }

    public function pushTbcDiagnosticReport(TbcScreening $record): array
    {
        $endpoint = "{$this->fhirUrl}/DiagnosticReport";
        $auth = $this->getAccessTokenWithMeta();

        if (!$auth['token']) {
            $record->update(['satusehat_status' => 'FAILED']);

            SatuSehatSyncLog::create([
                'patient_name' => $record->patient_name,
                'resource_type' => 'DiagnosticReport',
                'resource_id' => 'unconfigured-' . now()->format('His'),
                'sync_direction' => 'PUSH',
                'status' => 'FAILED',
                'payload_summary' => [
                    'org_id' => $this->orgId,
                    'endpoint' => $endpoint,
                    'http_status' => $auth['http_status'],
                    'kecamatan' => $record->kecamatan,
                    'result' => $record->toraks_result,
                    'error' => $auth['error'],
                    'mode' => $this->isConfigured() ? 'AUTH_FAILED' : 'UNCONFIGURED',
                ],
            ]);

            return [
                'ok' => false,
                'mode' => $this->isConfigured() ? 'AUTH_FAILED' : 'UNCONFIGURED',
                'http_status' => $auth['http_status'],
                'error' => $auth['error'],
            ];
        }

        $cleanNik = preg_replace('/\D/', '', (string) ($record->nik ?? ''));
        if (strlen($cleanNik) !== 16) {
            $record->update(['satusehat_status' => 'SKIPPED']);
            SatuSehatSyncLog::create([
                'patient_name' => $record->patient_name,
                'resource_type' => 'DiagnosticReport',
                'resource_id' => 'skip-invalid-nik-' . now()->format('His'),
                'sync_direction' => 'PUSH',
                'status' => 'SKIPPED',
                'payload_summary' => [
                    'org_id' => $this->orgId,
                    'endpoint' => $endpoint,
                    'reason' => 'NIK kosong atau bukan 16 digit (data uji / skrining mandiri tanpa NIK valid).',
                    'mode' => 'LIVE_FHIR',
                ],
            ]);

            return [
                'ok' => false,
                'skipped' => true,
                'mode' => 'LIVE_FHIR',
                'http_status' => 422,
                'error' => 'PUSH dilewati: NIK kosong atau bukan 16 digit.',
            ];
        }

        $lookup = $this->getPatientByNik($cleanNik);
        $ihsId = $lookup['ihs_id'] ?? null;

        if (!$ihsId) {
            $record->update(['satusehat_status' => 'SKIPPED']);
            SatuSehatSyncLog::create([
                'patient_name' => $record->patient_name,
                'resource_type' => 'DiagnosticReport',
                'resource_id' => 'skip-no-ihs-' . now()->format('His'),
                'sync_direction' => 'PUSH',
                'status' => 'SKIPPED',
                'payload_summary' => [
                    'org_id' => $this->orgId,
                    'endpoint' => $endpoint,
                    'reason' => 'IHS ID pasien belum terdaftar di SATUSEHAT staging (bukan kegagalan koneksi).',
                    'mode' => 'LIVE_FHIR',
                ],
            ]);

            return [
                'ok' => false,
                'skipped' => true,
                'mode' => 'LIVE_FHIR',
                'http_status' => 422,
                'error' => 'IHS ID pasien belum terdaftar di SATUSEHAT.',
            ];
        }

        $payload = [
            'resourceType' => 'DiagnosticReport',
            'status' => 'final',
            'code' => [
                'coding' => [[
                    'system' => 'http://loinc.org',
                    'code' => '30746-2',
                    'display' => 'XR Chest PA',
                ]],
            ],
            'subject' => ['reference' => "Patient/{$ihsId}"],
            'effectiveDateTime' => now()->toIso8601String(),
            'conclusion' => "{$record->toraks_result} (AI Confidence: {$record->ai_confidence}%)",
        ];

        $response = Http::timeout(15)->withToken($auth['token'])->post($endpoint, $payload);
        $remoteId = $response->successful() ? ($response->json('id') ?? null) : null;

        $record->update(['satusehat_status' => $remoteId ? 'SYNCED' : 'FAILED']);

        SatuSehatSyncLog::create([
            'patient_name' => $record->patient_name,
            'resource_type' => 'DiagnosticReport',
            'resource_id' => $remoteId ?? 'http-' . $response->status() . '-' . now()->format('His'),
            'sync_direction' => 'PUSH',
            'status' => $remoteId ? 'SUCCESS' : 'FAILED',
            'payload_summary' => [
                'org_id' => $this->orgId,
                'endpoint' => $endpoint,
                'http_status' => $response->status(),
                'kecamatan' => $record->kecamatan,
                'result' => $record->toraks_result,
                'confidence' => $record->ai_confidence,
                'error' => $remoteId ? null : mb_substr($response->body(), 0, 300),
                'mode' => 'LIVE_FHIR',
            ],
        ]);

        return [
            'ok' => $remoteId !== null,
            'mode' => 'LIVE_FHIR',
            'http_status' => $response->status(),
            'resource_id' => $remoteId,
            'error' => $remoteId ? null : $response->body(),
        ];
    }

    /**
     * Pull newly inputted/updated Observations from SATUSEHAT since last sync.
     * Never returns fake SUCCESS when credentials are missing or Kemenkes rejects the request.
     */
    public function pullRecentObservations(?string $sinceIso = null): array
    {
        $since = $sinceIso ?: now()->subMinutes(15)->toIso8601String();
        $endpoint = "{$this->fhirUrl}/Observation";
        $auth = $this->getAccessTokenWithMeta();

        if (!$auth['token']) {
            $mode = $this->isConfigured() ? 'AUTH_FAILED' : 'UNCONFIGURED';

            SatuSehatSyncLog::create([
                'resource_type' => 'Observation',
                'resource_id' => strtolower($mode) . '-' . now()->format('His'),
                'sync_direction' => 'PULL',
                'status' => 'FAILED',
                'payload_summary' => [
                    'org_id' => $this->orgId,
                    'endpoint' => $endpoint,
                    'since' => $since,
                    'http_status' => $auth['http_status'],
                    'error' => $auth['error'],
                    'mode' => $mode,
                ],
            ]);

            return [
                'ok' => false,
                'mode' => $mode,
                'endpoint' => $endpoint,
                'http_status' => $auth['http_status'],
                'fetched_count' => 0,
                'since' => $since,
                'error' => $auth['error'],
            ];
        }

        try {
            $response = Http::timeout(15)->withToken($auth['token'])->get($endpoint, [
                'performer' => "Organization/{$this->orgId}",
                '_lastUpdated' => "gt{$since}",
                '_count' => 50,
            ]);

            if ($response->successful()) {
                $entries = $response->json('entry') ?? [];
                $sampleIds = array_values(array_filter(array_map(
                    fn ($e) => $e['resource']['id'] ?? null,
                    array_slice($entries, 0, 5)
                )));

                SatuSehatSyncLog::create([
                    'resource_type' => 'Observation',
                    'resource_id' => 'batch-pull-' . now()->format('His'),
                    'sync_direction' => 'PULL',
                    'status' => 'SUCCESS',
                    'payload_summary' => [
                        'org_id' => $this->orgId,
                        'endpoint' => $endpoint,
                        'http_status' => $response->status(),
                        'since' => $since,
                        'fetched_count' => count($entries),
                        'sample_ids' => $sampleIds,
                        'mode' => 'LIVE_FHIR',
                    ],
                ]);

                return [
                    'ok' => true,
                    'mode' => 'LIVE_FHIR',
                    'endpoint' => $endpoint,
                    'http_status' => $response->status(),
                    'fetched_count' => count($entries),
                    'sample_ids' => $sampleIds,
                    'since' => $since,
                ];
            }

            SatuSehatSyncLog::create([
                'resource_type' => 'Observation',
                'resource_id' => 'http-' . $response->status() . '-' . now()->format('His'),
                'sync_direction' => 'PULL',
                'status' => 'FAILED',
                'payload_summary' => [
                    'org_id' => $this->orgId,
                    'endpoint' => $endpoint,
                    'http_status' => $response->status(),
                    'since' => $since,
                    'error' => mb_substr($response->body(), 0, 300),
                    'mode' => 'LIVE_FHIR',
                ],
            ]);

            return [
                'ok' => false,
                'mode' => 'LIVE_FHIR',
                'endpoint' => $endpoint,
                'http_status' => $response->status(),
                'fetched_count' => 0,
                'since' => $since,
                'error' => $response->body(),
            ];
        } catch (\Throwable $e) {
            return [
                'ok' => false,
                'mode' => 'LIVE_FHIR',
                'endpoint' => $endpoint,
                'http_status' => 0,
                'fetched_count' => 0,
                'since' => $since,
                'error' => $e->getMessage(),
            ];
        }
    }
}
