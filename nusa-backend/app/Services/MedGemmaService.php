<?php

namespace App\Services;

use App\Models\AggregateDiseaseStat;
use App\Models\TatalaksanaQueue;
use App\Models\TbcScreening;
use App\Models\Village;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;

class MedGemmaService
{
    protected string $provider;
    protected string $baseUrl;
    protected string $model;
    protected string $apiKey;

    public function __construct(protected SatuSehatService $satuSehat)
    {
        $this->provider = (string) config('services.medgemma.provider', 'ollama');
        $this->baseUrl = rtrim((string) config('services.medgemma.base_url', 'http://127.0.0.1:11434'), '/');
        $this->model = (string) config('services.medgemma.model', 'medgemma-2-e4b-it');
        $this->apiKey = (string) config('services.medgemma.api_key', '');
    }

    public function getStatus(): array
    {
        if ($this->provider === 'ollama') {
            try {
                $res = Http::timeout(4)->get("{$this->baseUrl}/api/tags");
                if ($res->successful()) {
                    $models = collect($res->json('models', []))
                        ->pluck('name')
                        ->values()
                        ->all();
                    $hasTargetModel = collect($models)->contains(
                        fn ($m) => str_contains(strtolower((string) $m), strtolower($this->model))
                    );

                    return [
                        'online' => true,
                        'provider' => 'ollama',
                        'base_url' => $this->baseUrl,
                        'model' => $this->model,
                        'model_installed' => $hasTargetModel,
                        'installed_models' => $models,
                        'hint' => $hasTargetModel
                            ? 'Ollama aktif & model MedGemma 2 siap digunakan.'
                            : "Ollama aktif, namun model '{$this->model}' belum terpasang. Jalankan: ollama pull {$this->model}",
                    ];
                }

                return [
                    'online' => false,
                    'provider' => 'ollama',
                    'base_url' => $this->baseUrl,
                    'model' => $this->model,
                    'model_installed' => false,
                    'installed_models' => [],
                    'hint' => "Ollama merespons HTTP {$res->status()}.",
                ];
            } catch (\Throwable $e) {
                return [
                    'online' => false,
                    'provider' => 'ollama',
                    'base_url' => $this->baseUrl,
                    'model' => $this->model,
                    'model_installed' => false,
                    'installed_models' => [],
                    'hint' => 'Server Ollama belum berjalan di ' . $this->baseUrl . '. Jalankan `ollama serve` di lokal/VPS, atau ganti MEDGEMMA_PROVIDER ke huggingface/openai_compatible di /admin.',
                ];
            }
        }

        $configured = $this->apiKey !== '' && $this->baseUrl !== '';
        return [
            'online' => $configured,
            'provider' => $this->provider,
            'base_url' => $this->baseUrl,
            'model' => $this->model,
            'model_installed' => $configured,
            'installed_models' => [$this->model],
            'hint' => $configured
                ? "Endpoint {$this->provider} ({$this->model}) terkonfigurasi dan siap dipanggil."
                : 'MEDGEMMA_API_KEY atau MEDGEMMA_BASE_URL belum diisi di /admin (.env).',
        ];
    }

    public function getToolDefinitions(): array
    {
        return [
            [
                'type' => 'function',
                'function' => [
                    'name' => 'get_village_epidemiology',
                    'description' => 'Ambil data epidemiologi resmi (CKG, Diabetes Melitus, Hipertensi, dan skrining TBC) untuk desa tertentu di Kecamatan Jiwan, Kab. Madiun.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'village_name' => [
                                'type' => 'string',
                                'description' => 'Nama desa di Kec. Jiwan, misal: Jiwan, Bukur, Sambirejo, Sukolilo, Kincang Wetan, Kwangsen, Metesih, Grobogan, Bedoho, Bibrik, Klagenserut, Ngetrep, Teguhan, Wayut.',
                            ],
                        ],
                        'required' => ['village_name'],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'get_patient_tatalaksana',
                    'description' => 'Cari riwayat antrean tatalaksana PTM dan skrining TBC pasien di Puskesmas Jiwan berdasarkan nama atau desa.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'query' => [
                                'type' => 'string',
                                'description' => 'Nama pasien atau nama desa.',
                            ],
                        ],
                        'required' => ['query'],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'query_satusehat_status',
                    'description' => 'Cek status koneksi LIVE_FHIR SATUSEHAT Kemenkes untuk Organization ID Puskesmas Jiwan.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => new \stdClass(),
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'calculate_clinical_risk',
                    'description' => 'Hitung skor klinis objektif untuk Hipertensi (JNC-8), Diabetes (PERKENI), dan Risiko TBC (Pedoman Nasional Penanggulangan TBC Kemenkes RI).',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'systolic' => ['type' => 'integer', 'description' => 'Tekanan darah sistolik (mmHg)'],
                            'diastolic' => ['type' => 'integer', 'description' => 'Tekanan darah diastolik (mmHg)'],
                            'gds' => ['type' => 'integer', 'description' => 'Gula darah sewaktu (mg/dL)'],
                            'batuk_2_minggu' => ['type' => 'boolean', 'description' => 'Batuk >= 2 minggu'],
                            'demam_keringat_malam' => ['type' => 'boolean', 'description' => 'Demam/keringat malam'],
                            'berat_badan_turun' => ['type' => 'boolean', 'description' => 'Berat badan turun tanpa sebab'],
                        ],
                    ],
                ],
            ],
        ];
    }

    public function executeTool(string $name, array $args): array
    {
        return match ($name) {
            'get_village_epidemiology' => $this->toolVillageEpidemiology((string) ($args['village_name'] ?? 'Jiwan')),
            'get_patient_tatalaksana' => $this->toolPatientTatalaksana((string) ($args['query'] ?? '')),
            'query_satusehat_status' => [
                'configured' => $this->satuSehat->isConfigured(),
                'mode' => $this->satuSehat->isConfigured() ? 'LIVE_FHIR' : 'UNCONFIGURED',
                'org_id' => config('services.satusehat.org_id'),
                'fhir_url' => config('services.satusehat.fhir_url'),
            ],
            'calculate_clinical_risk' => $this->toolClinicalRisk($args),
            default => ['error' => "Tool '{$name}' tidak dikenal."],
        };
    }

    protected function toolVillageEpidemiology(string $villageName): array
    {
        $village = Village::whereRaw('LOWER(name) = ?', [strtolower(trim($villageName))])
            ->orWhere('name', 'like', '%' . trim($villageName) . '%')
            ->first();

        if (!$village) {
            return ['found' => false, 'message' => "Desa '{$villageName}' tidak ditemukan di Kec. Jiwan."];
        }

        $stat = AggregateDiseaseStat::where('village_id', $village->id)->orderByDesc('year')->first();
        $tbcCount = TbcScreening::where('desa', $village->name)->where('toraks_result', '!=', 'Normal')->count();

        return [
            'found' => true,
            'village' => $village->name,
            'district' => $village->district,
            'coordinates' => ['lat' => $village->center_lat, 'lng' => $village->center_lng],
            'year' => $stat?->year ?? 2026,
            'total_screened_ckg' => $stat?->total_screened ?? 0,
            'total_dm_cases' => $stat?->total_dm_cases ?? 0,
            'total_ht_cases' => $stat?->total_ht_cases ?? 0,
            'tbc_suspect_or_active' => $tbcCount,
        ];
    }

    protected function toolPatientTatalaksana(string $query): array
    {
        $q = trim($query);
        $queues = TatalaksanaQueue::when($q !== '', function ($builder) use ($q) {
            $builder->where('name', 'like', "%{$q}%")
                ->orWhere('village_name', 'like', "%{$q}%");
        })->orderByDesc('id')->limit(5)->get(['name', 'village_name', 'exam_result', 'cluster', 'status', 'last_service_date']);

        $tbc = TbcScreening::when($q !== '', function ($builder) use ($q) {
            $builder->where('patient_name', 'like', "%{$q}%")
                ->orWhere('desa', 'like', "%{$q}%");
        })->orderByDesc('id')->limit(5)->get(['patient_name', 'desa', 'toraks_result', 'ai_confidence', 'satusehat_status']);

        return [
            'tatalaksana_queue' => $queues,
            'tbc_screenings' => $tbc,
        ];
    }

    protected function toolClinicalRisk(array $args): array
    {
        $sys = (int) ($args['systolic'] ?? 120);
        $dia = (int) ($args['diastolic'] ?? 80);
        $gds = (int) ($args['gds'] ?? 100);
        $tbScore = (!empty($args['batuk_2_minggu']) ? 1 : 0)
            + (!empty($args['demam_keringat_malam']) ? 1 : 0)
            + (!empty($args['berat_badan_turun']) ? 1 : 0);

        $htStage = ($sys >= 140 || $dia >= 90)
            ? 'Hipertensi (Perlu Evaluasi & Terapi)'
            : (($sys >= 130 || $dia >= 80) ? 'Prehipertensi / Tekanan Darah Meningkat' : 'Normal');

        $dmStage = $gds >= 200
            ? 'Curiga Diabetes Melitus (GDS >= 200 mg/dL, rujuk GDP/HbA1c)'
            : ($gds >= 140 ? 'Prediabetes / Evaluasi Ulang' : 'Normal');

        $tbStage = $tbScore >= 2
            ? 'Suspek Tinggi TB Paru (Wajib Pemeriksaan TCM/GeneXpert & Foto Toraks)'
            : ($tbScore === 1 ? 'Observasi Gejala TBC (Edukasi & Kontrol 14 hari)' : 'Risiko Rendah TBC');

        return [
            'blood_pressure_status' => $htStage,
            'glucose_status' => $dmStage,
            'tb_clinical_score' => $tbScore,
            'tb_risk_status' => $tbStage,
            'guideline_refs' => [
                'KMK RI HK.01.07/MENKES/755/2019 (PNPK Tatalaksana Tuberkulosis)',
                'PERKENI 2021 (Konsensus Pengelolaan DM Tipe 2)',
                'JNC-8 / Kemenkes PTM Klaster 3',
            ],
        ];
    }

    public function getAgentLogs(): array
    {
        $path = storage_path('app/medgemma_agent_logs.json');
        if (!File::exists($path)) {
            return [];
        }
        $data = json_decode(File::get($path), true);
        return is_array($data) ? $data : [];
    }

    public function recordAgentLog(array $entry): void
    {
        $path = storage_path('app/medgemma_agent_logs.json');
        $logs = $this->getAgentLogs();
        array_unshift($logs, $entry);
        File::put($path, json_encode(array_slice($logs, 0, 50), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    }

    public function runClinicalAgent(string $prompt, ?string $imageBase64 = null, string $imageMime = 'image/jpeg', ?string $actorName = null): array
    {
        $startedAt = microtime(true);
        $systemPrompt = implode("\n", [
            'Anda adalah Asisten Klinis MedGemma 2 untuk Puskesmas Jiwan, Kabupaten Madiun (sistem NUSA Sehati).',
            'Gunakan tool yang tersedia untuk mengambil data epidemiologi desa, riwayat tatalaksana/TBC pasien, status SATUSEHAT, dan menghitung skor klinis secara objektif sebelum menjawab.',
            'Selalu cantumkan sumber data/pedoman klinis yang relevan dan ingatkan bahwa hasil AI memerlukan verifikasi dokter/tenaga medis.',
        ]);

        $res = $this->provider === 'ollama'
            ? $this->runOllamaAgent($systemPrompt, $prompt, $imageBase64)
            : $this->runOpenAiCompatibleAgent($systemPrompt, $prompt, $imageBase64, $imageMime);

        if (!($res['ok'] ?? false) && !empty(env('GEMINI_API_KEY'))) {
            $geminiRes = $this->runGeminiAgent($systemPrompt, $prompt, $imageBase64, $imageMime);
            if ($geminiRes['ok'] ?? false) {
                $geminiRes['fallback_from'] = $res['error'] ?? $this->provider;
                $res = $geminiRes;
            }
        }

        $durationMs = (int) round((microtime(true) - $startedAt) * 1000);
        $toolsCalled = array_values(array_unique(array_map(
            fn ($t) => $t['tool'] ?? '',
            $res['tool_trace'] ?? []
        )));

        $this->recordAgentLog([
            'id' => uniqid('mg_'),
            'timestamp' => now()->toIso8601String(),
            'actor' => $actorName ?: 'Petugas Nakes',
            'provider' => $res['provider'] ?? $this->provider,
            'model' => $res['model'] ?? $this->model,
            'endpoint' => $res['endpoint'] ?? $this->baseUrl,
            'http_status' => $res['http_status'] ?? null,
            'duration_ms' => $durationMs,
            'status' => ($res['ok'] ?? false) ? 'LIVE_AI_VERIFIED' : 'FAILED',
            'tools_called' => array_values(array_filter($toolsCalled)),
            'tool_trace' => $res['tool_trace'] ?? [],
            'prompt_preview' => mb_substr($prompt, 0, 140),
            'error' => $res['error'] ?? null,
        ]);

        return $res;
    }

    protected function runGeminiAgent(string $systemPrompt, string $prompt, ?string $imageBase64, string $imageMime): array
    {
        $apiKey = (string) env('GEMINI_API_KEY');
        $endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key={$apiKey}";
        $parts = [['text' => $systemPrompt . "\n\n" . $prompt]];
        if ($imageBase64) {
            $parts[] = [
                'inlineData' => [
                    'mimeType' => $imageMime,
                    'data' => $imageBase64,
                ],
            ];
        }
        try {
            $resp = Http::withoutVerifying()->timeout(25)->post($endpoint, [
                'contents' => [['parts' => $parts]],
            ]);
            if ($resp->successful()) {
                $answer = (string) $resp->json('candidates.0.content.parts.0.text', '');
                return [
                    'ok' => $answer !== '',
                    'provider' => 'gemini',
                    'model' => 'gemini-3.5-flash-lite',
                    'endpoint' => 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite',
                    'http_status' => $resp->status(),
                    'answer' => $answer,
                    'tool_trace' => [],
                    'error' => $answer === '' ? 'Respons Gemini kosong.' : null,
                ];
            }
            return [
                'ok' => false,
                'provider' => 'gemini',
                'model' => 'gemini-3.5-flash-lite',
                'endpoint' => $endpoint,
                'http_status' => $resp->status(),
                'error' => 'Gemini HTTP ' . $resp->status(),
            ];
        } catch (\Throwable $e) {
            return [
                'ok' => false,
                'provider' => 'gemini',
                'model' => 'gemini-3.5-flash-lite',
                'endpoint' => $endpoint,
                'error' => $e->getMessage(),
            ];
        }
    }

    protected function runOllamaAgent(string $systemPrompt, string $prompt, ?string $imageBase64): array
    {
        $endpoint = "{$this->baseUrl}/api/chat";
        $userMsg = ['role' => 'user', 'content' => $prompt];
        if ($imageBase64) {
            $userMsg['images'] = [$imageBase64];
        }

        $messages = [
            ['role' => 'system', 'content' => $systemPrompt],
            $userMsg,
        ];
        $tools = $this->getToolDefinitions();
        $toolTrace = [];

        $ollamaOptions = [
            'num_ctx' => 2048,
            'num_predict' => 260,
            'temperature' => 0.2,
        ];

        for ($step = 1; $step <= 3; $step++) {
            try {
                $payload = [
                    'model' => $this->model,
                    'messages' => $messages,
                    'tools' => $tools,
                    'stream' => false,
                    'keep_alive' => '30m',
                    'options' => $ollamaOptions,
                ];
                $res = Http::timeout(150)->post($endpoint, $payload);

                // Retry without tools if the GGUF template does not support Ollama native tool-calling
                if (!$res->successful() && isset($payload['tools']) && str_contains(strtolower($res->body()), 'does not support tools')) {
                    unset($payload['tools']);
                    $res = Http::timeout(150)->post($endpoint, $payload);
                }

                // Auto-fallback to CPU RAM if GPU VRAM is full (cudaMalloc out of memory)
                if (!$res->successful() && empty($ollamaOptions) && (
                    str_contains($res->body(), 'out of memory') ||
                    str_contains($res->body(), 'unable to allocate') ||
                    str_contains($res->body(), 'CUDA')
                )) {
                    $ollamaOptions = ['num_gpu' => 0, 'num_ctx' => 4096];
                    $payload['options'] = $ollamaOptions;
                    $res = Http::timeout(180)->post($endpoint, $payload);
                }
            } catch (\Throwable $e) {
                return [
                    'ok' => false,
                    'provider' => 'ollama',
                    'model' => $this->model,
                    'endpoint' => $endpoint,
                    'http_status' => 0,
                    'tool_trace' => $toolTrace,
                    'error' => 'Gagal terhubung ke Ollama di ' . $this->baseUrl . ': ' . $e->getMessage(),
                ];
            }

            if (!$res->successful()) {
                return [
                    'ok' => false,
                    'provider' => 'ollama',
                    'model' => $this->model,
                    'endpoint' => $endpoint,
                    'http_status' => $res->status(),
                    'tool_trace' => $toolTrace,
                    'error' => mb_substr($res->body(), 0, 500),
                ];
            }

            $msg = $res->json('message', []);
            $messages[] = $msg;
            $toolCalls = $msg['tool_calls'] ?? [];

            if (empty($toolCalls)) {
                return [
                    'ok' => true,
                    'provider' => 'ollama',
                    'model' => $this->model,
                    'endpoint' => $endpoint,
                    'http_status' => $res->status(),
                    'tool_trace' => $toolTrace,
                    'answer' => (string) ($msg['content'] ?? ''),
                ];
            }

            foreach ($toolCalls as $call) {
                $fnName = $call['function']['name'] ?? '';
                $args = $call['function']['arguments'] ?? [];
                if (is_string($args)) {
                    $args = json_decode($args, true) ?? [];
                }
                $output = $this->executeTool($fnName, is_array($args) ? $args : []);
                $toolTrace[] = ['step' => $step, 'tool' => $fnName, 'args' => $args, 'result' => $output];
                $messages[] = [
                    'role' => 'tool',
                    'content' => json_encode($output, JSON_UNESCAPED_UNICODE),
                ];
            }
        }

        return [
            'ok' => true,
            'provider' => 'ollama',
            'model' => $this->model,
            'endpoint' => $endpoint,
            'http_status' => 200,
            'tool_trace' => $toolTrace,
            'answer' => (string) ($messages[count($messages) - 1]['content'] ?? ''),
        ];
    }

    protected function runOpenAiCompatibleAgent(string $systemPrompt, string $prompt, ?string $imageBase64, string $imageMime): array
    {
        if ($this->apiKey === '' || $this->baseUrl === '') {
            return [
                'ok' => false,
                'provider' => $this->provider,
                'model' => $this->model,
                'endpoint' => $this->baseUrl,
                'http_status' => null,
                'tool_trace' => [],
                'error' => 'MEDGEMMA_API_KEY atau MEDGEMMA_BASE_URL belum diisi di /admin (.env).',
            ];
        }

        $base = $this->provider === 'huggingface' && !str_contains($this->baseUrl, '/v1')
            ? "{$this->baseUrl}/v1"
            : $this->baseUrl;
        $endpoint = str_ends_with($base, '/chat/completions') ? $base : "{$base}/chat/completions";

        $userContent = $imageBase64
            ? [
                ['type' => 'text', 'text' => $prompt],
                ['type' => 'image_url', 'image_url' => ['url' => "data:{$imageMime};base64,{$imageBase64}"]],
            ]
            : $prompt;

        $messages = [
            ['role' => 'system', 'content' => $systemPrompt],
            ['role' => 'user', 'content' => $userContent],
        ];
        $tools = $this->getToolDefinitions();
        $toolTrace = [];

        for ($step = 1; $step <= 3; $step++) {
            try {
                $res = Http::timeout(90)
                    ->withToken($this->apiKey)
                    ->post($endpoint, [
                        'model' => $this->model,
                        'messages' => $messages,
                        'tools' => $tools,
                        'temperature' => 0.2,
                    ]);
            } catch (\Throwable $e) {
                return [
                    'ok' => false,
                    'provider' => $this->provider,
                    'model' => $this->model,
                    'endpoint' => $endpoint,
                    'http_status' => 0,
                    'tool_trace' => $toolTrace,
                    'error' => $e->getMessage(),
                ];
            }

            if (!$res->successful()) {
                return [
                    'ok' => false,
                    'provider' => $this->provider,
                    'model' => $this->model,
                    'endpoint' => $endpoint,
                    'http_status' => $res->status(),
                    'tool_trace' => $toolTrace,
                    'error' => mb_substr($res->body(), 0, 500),
                ];
            }

            $msg = $res->json('choices.0.message', []);
            $messages[] = $msg;
            $toolCalls = $msg['tool_calls'] ?? [];

            if (empty($toolCalls)) {
                return [
                    'ok' => true,
                    'provider' => $this->provider,
                    'model' => $this->model,
                    'endpoint' => $endpoint,
                    'http_status' => $res->status(),
                    'tool_trace' => $toolTrace,
                    'answer' => (string) ($msg['content'] ?? ''),
                ];
            }

            foreach ($toolCalls as $call) {
                $fnName = $call['function']['name'] ?? '';
                $args = json_decode((string) ($call['function']['arguments'] ?? '{}'), true) ?? [];
                $output = $this->executeTool($fnName, is_array($args) ? $args : []);
                $toolTrace[] = ['step' => $step, 'tool' => $fnName, 'args' => $args, 'result' => $output];
                $messages[] = [
                    'role' => 'tool',
                    'tool_call_id' => $call['id'] ?? ('call_' . $step),
                    'content' => json_encode($output, JSON_UNESCAPED_UNICODE),
                ];
            }
        }

        return [
            'ok' => true,
            'provider' => $this->provider,
            'model' => $this->model,
            'endpoint' => $endpoint,
            'http_status' => 200,
            'tool_trace' => $toolTrace,
            'answer' => (string) ($messages[count($messages) - 1]['content'] ?? ''),
        ];
    }

    /**
     * Generate personalized Smart-Triage questions via MedGemma 2 based on prior clinical history.
     */
    public function generateTriageQuestions(array $ctx, ?string $actorName = null): array
    {
        $name = $ctx['name'] ?? 'Pasien';
        $nik = $ctx['nik'] ?? '-';
        $village = $ctx['village_name'] ?? 'Jiwan';
        $priorFinding = trim((string) ($ctx['prior_finding'] ?? ''));
        $priorDate = trim((string) ($ctx['prior_date'] ?? ''));
        $conditions = $ctx['prior_conditions'] ?? [];
        $hasPrior = $priorFinding !== '' || !empty($conditions);

        $historyText = $hasPrior
            ? "Pasien SUDAH memiliki riwayat pemeriksaan sebelumnya ({$priorDate}): {$priorFinding}. Kondisi FHIR: " . json_encode($conditions, JSON_UNESCAPED_UNICODE)
            : "Pasien BELUM memiliki riwayat penyakit/pemeriksaan sebelumnya (skrining preventif CKG baru).";

        $prompt = "Anda adalah asisten triase klinis Puskesmas Jiwan (Smart-Triage SEHATI).\n"
            . "Pasien: {$name} (NIK: {$nik}, Desa: {$village}).\n"
            . "Status riwayat: {$historyText}\n\n"
            . "Tugas Anda: Buat 4 pertanyaan wawancara singkat untuk petugas/audio avatar kepada pasien agar triase cepat & akurat.\n"
            . ($hasPrior
                ? "Karena pasien SUDAH memiliki riwayat sebelumnya, fokuskan pertanyaan pada keluhan lanjutan, kepatuhan obat/diet, gejala perburukan, dan keluhan baru (termasuk skrining batuk >= 2 minggu jika relevan)."
                : "Karena pasien BELUM pernah sakit/baru skrining awal, fokuskan pertanyaan pada skrining preventif CKG: riwayat keluarga DM/Hipertensi, batuk >= 2 minggu/keringat malam, pola makan/merokok, dan keluhan fisik saat ini.")
            . "\n\nBalas HANYA dengan JSON valid tanpa markdown fence:\n"
            . '{"patient_type":"' . ($hasPrior ? 'pasien_lama_riwayat' : 'pasien_baru_preventif') . '","greeting_audio":"kalimat sapaan ramah untuk dibacakan audio avatar","questions":[{"id":1,"question":"pertanyaan singkat jelas","reason":"alasan klinis singkat","risk_if_yes":"kuning"}],"recommended_triage":"' . ($hasPrior ? 'kuning' : 'hijau') . '"}';

        $res = $this->runClinicalAgent($prompt, null, 'image/jpeg', $actorName);
        $raw = trim((string) ($res['answer'] ?? ''));

        $parsed = null;
        if ($raw !== '') {
            $clean = preg_replace('/^```(?:json)?\s*|\s*```$/m', '', $raw);
            $decoded = json_decode((string) $clean, true);
            if (!is_array($decoded) && preg_match('/\{.*\}/s', (string) $clean, $m)) {
                $decoded = json_decode($m[0], true);
            }
            if (is_array($decoded) && !empty($decoded['questions'])) {
                $parsed = $decoded;
            }
        }

        if (!$parsed) {
            $parsed = [
                'patient_type' => $hasPrior ? 'pasien_lama_riwayat' : 'pasien_baru_preventif',
                'greeting_audio' => $hasPrior
                    ? "Selamat datang {$name}. Berdasarkan catatan pemeriksaan sebelumnya mengenai {$priorFinding}, izinkan saya menanyakan beberapa hal untuk evaluasi hari ini."
                    : "Selamat datang {$name} di Cek Kesehatan Gratis Puskesmas Jiwan. Mari kita jawab beberapa pertanyaan skrining awal hari ini.",
                'questions' => $hasPrior
                    ? [
                        ['id' => 1, 'question' => 'Apakah keluhan terkait riwayat sebelumnya masih dirasakan atau bertambah berat minggu ini?', 'reason' => 'Evaluasi progresivitas gejala pasca-skrining sebelumnya', 'risk_if_yes' => 'kuning'],
                        ['id' => 2, 'question' => 'Apakah Anda rutin mengonsumsi obat atau menjalankan anjuran diet/olahraga dari pemeriksaan terakhir?', 'reason' => 'Kepatuhan tatalaksana & kontrol PTM', 'risk_if_yes' => 'hijau'],
                        ['id' => 3, 'question' => 'Apakah ada keluhan batuk lebih dari 2 minggu, demam, atau penurunan berat badan?', 'reason' => 'Penapisan dini TBC Klaster 4', 'risk_if_yes' => 'merah'],
                        ['id' => 4, 'question' => 'Apakah saat ini ada pusing hebat, nyeri dada, atau lemas mendadak?', 'reason' => 'Deteksi tanda bahaya kegawatdaruratan', 'risk_if_yes' => 'merah'],
                    ]
                    : [
                        ['id' => 1, 'question' => 'Apakah saat ini Anda merasakan keluhan seperti pusing, mudah haus, atau sering lemas?', 'reason' => 'Skrining dini Hipertensi & Diabetes Melitus', 'risk_if_yes' => 'kuning'],
                        ['id' => 2, 'question' => 'Apakah ada batuk lebih dari 2 minggu, keringat malam, atau kontak erat dengan penderita TBC?', 'reason' => 'Penapisan awal TBC Paru (Klaster 4)', 'risk_if_yes' => 'merah'],
                        ['id' => 3, 'question' => 'Apakah ada keluarga kandung yang memiliki riwayat Diabetes atau Tekanan Darah Tinggi?', 'reason' => 'Identifikasi faktor risiko genetik PTM', 'risk_if_yes' => 'kuning'],
                        ['id' => 4, 'question' => 'Apakah Anda merokok atau kurang melakukan aktivitas fisik minimal 30 menit per hari?', 'reason' => 'Evaluasi gaya hidup & edukasi CKG', 'risk_if_yes' => 'hijau'],
                    ],
                'recommended_triage' => $hasPrior ? 'kuning' : 'hijau',
            ];
        }

        return [
            'ok' => $res['ok'] ?? false,
            'model' => $res['model'] ?? $this->model,
            'provider' => $res['provider'] ?? $this->provider,
            'http_status' => $res['http_status'] ?? null,
            'duration_ms' => $res['duration_ms'] ?? null,
            'triage' => $parsed,
        ];
    }
}

