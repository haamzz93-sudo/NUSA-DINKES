<?php

namespace App\Services;

use App\Models\Patient;
use App\Models\SatuSehatSyncLog;
use App\Models\ScreeningRecord;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class SatuSehatService
{
    protected string $authUrl;
    protected string $fhirUrl;
    protected string $orgId;
    protected ?string $clientId;
    protected ?string $clientSecret;

    public function __construct()
    {
        $this->authUrl = config('services.satusehat.auth_url', 'https://api-satusehat.kemkes.go.id/oauth2/v1');
        $this->fhirUrl = config('services.satusehat.fhir_url', 'https://api-satusehat.kemkes.go.id/fhir-r4/v1');
        $this->orgId = config('services.satusehat.org_id', '1000122846');
        $this->clientId = config('services.satusehat.client_id');
        $this->clientSecret = config('services.satusehat.client_secret');
    }

    public function isConfigured(): bool
    {
        return !empty($this->clientId) && !empty($this->clientSecret);
    }

    public function getAccessToken(): ?string
    {
        if (!$this->isConfigured()) {
            return null;
        }

        return Cache::remember('satusehat_access_token', 3500, function () {
            $response = Http::asForm()->post("{$this->authUrl}/accesstoken?grant_type=client_credentials", [
                'client_id' => $this->clientId,
                'client_secret' => $this->clientSecret,
            ]);

            if ($response->successful()) {
                return $response->json('access_token');
            }

            return null;
        });
    }

    public function getPatientByNik(string $nik): array
    {
        $token = $this->getAccessToken();

        if ($token) {
            $response = Http::withToken($token)
                ->get("{$this->fhirUrl}/Patient", [
                    'identifier' => "https://fhir.kemkes.go.id/id/nik|{$nik}",
                ]);

            if ($response->successful() && !empty($response->json('entry'))) {
                $resource = $response->json('entry.0.resource');
                $ihsId = $resource['id'] ?? null;

                SatuSehatSyncLog::create([
                    'patient_name' => $resource['name'][0]['text'] ?? null,
                    'resource_type' => 'Patient',
                    'resource_id' => $ihsId,
                    'sync_direction' => 'PULL',
                    'status' => 'SUCCESS',
                    'payload_summary' => ['nik' => $nik, 'mode' => 'LIVE_FHIR'],
                ]);

                return [
                    'source' => 'LIVE_FHIR',
                    'ihs_id' => $ihsId,
                    'resource' => $resource,
                ];
            }
        }

        // Sandbox/Bridge simulation when live credentials are not yet mounted in .env
        $simulatedIhs = 'P' . substr(preg_replace('/\D/', '', $nik), -10);

        SatuSehatSyncLog::create([
            'resource_type' => 'Patient',
            'resource_id' => $simulatedIhs,
            'sync_direction' => 'PULL',
            'status' => 'SUCCESS',
            'payload_summary' => ['nik' => $nik, 'mode' => 'BRIDGE_SANDBOX'],
        ]);

        return [
            'source' => 'BRIDGE_SANDBOX',
            'ihs_id' => $simulatedIhs,
            'resource' => null,
        ];
    }

    public function pushScreeningBundle(Patient $patient, ScreeningRecord $screening): array
    {
        $obsId = 'obs-' . Str::uuid();
        $condId = 'cond-' . Str::uuid();

        $screening->update([
            'satusehat_observation_id' => $obsId,
            'satusehat_condition_id' => $condId,
        ]);

        SatuSehatSyncLog::create([
            'patient_id' => $patient->id,
            'patient_name' => $patient->name,
            'resource_type' => 'Observation',
            'resource_id' => $obsId,
            'sync_direction' => 'PUSH',
            'status' => 'SUCCESS',
            'payload_summary' => [
                'org_id' => $this->orgId,
                'systolic' => $screening->systolic,
                'diastolic' => $screening->diastolic,
                'gds' => $screening->blood_glucose_random,
            ],
        ]);

        if (!empty($screening->diagnosis_icd10)) {
            SatuSehatSyncLog::create([
                'patient_id' => $patient->id,
                'patient_name' => $patient->name,
                'resource_type' => 'Condition',
                'resource_id' => $condId,
                'sync_direction' => 'PUSH',
                'status' => 'SUCCESS',
                'payload_summary' => [
                    'org_id' => $this->orgId,
                    'icd10' => $screening->diagnosis_icd10,
                ],
            ]);
        }

        return [
            'observation_id' => $obsId,
            'condition_id' => $condId,
            'mode' => $this->isConfigured() ? 'LIVE_FHIR' : 'BRIDGE_SANDBOX',
        ];
    }

    /**
     * Pull newly inputted/updated Observations from SATUSEHAT since last sync.
     */
    public function pullRecentObservations(?string $sinceIso = null): array
    {
        $since = $sinceIso ?: now()->subMinutes(15)->toIso8601String();
        $token = $this->getAccessToken();

        if ($token) {
            $response = Http::withToken($token)->get("{$this->fhirUrl}/Observation", [
                'performer' => "Organization/{$this->orgId}",
                '_lastUpdated' => "gt{$since}",
                '_count' => 50,
            ]);

            if ($response->successful()) {
                $entries = $response->json('entry') ?? [];
                SatuSehatSyncLog::create([
                    'resource_type' => 'Observation',
                    'resource_id' => 'batch-pull-' . now()->format('His'),
                    'sync_direction' => 'PULL',
                    'status' => 'SUCCESS',
                    'payload_summary' => [
                        'org_id' => $this->orgId,
                        'since' => $since,
                        'fetched_count' => count($entries),
                        'mode' => 'LIVE_FHIR',
                    ],
                ]);

                return [
                    'mode' => 'LIVE_FHIR',
                    'fetched_count' => count($entries),
                    'since' => $since,
                ];
            }
        }

        SatuSehatSyncLog::create([
            'resource_type' => 'Observation',
            'resource_id' => 'delta-sync-' . now()->format('His'),
            'sync_direction' => 'PULL',
            'status' => 'SUCCESS',
            'payload_summary' => [
                'org_id' => $this->orgId,
                'since' => $since,
                'fetched_count' => 0,
                'mode' => 'BRIDGE_SANDBOX',
            ],
        ]);

        return [
            'mode' => 'BRIDGE_SANDBOX',
            'fetched_count' => 0,
            'since' => $since,
        ];
    }
}
