"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Send,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  RefreshCw,
  Stethoscope,
  Cpu,
} from "lucide-react";
import { AuthGuard } from "@/components/AuthGuard";
import { AiPromptSettingsManager } from "@/components/admin/AiPromptSettingsManager";
import { fetchApi } from "@/lib/api";

interface MedGemmaStatus {
  online: boolean;
  provider: string;
  base_url: string;
  model: string;
  model_installed: boolean;
  installed_models: string[];
  hint: string;
}

interface ToolTraceItem {
  step: number;
  tool: string;
  args: Record<string, unknown>;
  result: Record<string, unknown>;
}

interface MedGemmaAnalyzeResult {
  ok: boolean;
  provider: string;
  model: string;
  endpoint?: string;
  http_status?: number | null;
  tool_trace?: ToolTraceItem[];
  answer?: string;
  error?: string;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

const PRESET_PROMPTS = [
  "Cek data epidemiologi Desa Jiwan, lalu hitung risiko klinis pasien dengan TD 155/95 mmHg, GDS 220 mg/dL, batuk 2 minggu, dan berikan rekomendasi tatalaksana Kemenkes.",
  "Cari riwayat antrean tatalaksana dan skrining TBC di Desa Sambirejo, lalu cek status koneksi SATUSEHAT Puskesmas Jiwan.",
  "Analisis kondisi epidemiologi DM dan Hipertensi di Desa Kincang Wetan & Sukolilo, serta sarankan prioritas intervensi Klaster 3/4.",
];

export default function MedGemmaAgentPage() {
  const [status, setStatus] = useState<MedGemmaStatus | null>(null);
  const [prompt, setPrompt] = useState(PRESET_PROMPTS[0]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [response, setResponse] = useState<MedGemmaAnalyzeResult | null>(null);

  const loadStatus = async () => {
    setChecking(true);
    const res = await fetchApi<MedGemmaStatus>("/medgemma/status");
    if (res) setStatus(res);
    setChecking(false);
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    setResponse(null);

    const formData = new FormData();
    formData.append("prompt", prompt);
    if (imageFile) {
      formData.append("image", imageFile);
    }

    const token = typeof window !== "undefined" ? localStorage.getItem("nusa_token") : null;
    try {
      const res = await fetch(`${API_BASE}/medgemma/analyze`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });
      const json = await res.json().catch(() => null);
      if (json?.result) {
        setResponse(json.result);
      } else {
        setResponse({
          ok: false,
          provider: status?.provider || "ollama",
          model: status?.model || "medgemma-2-e4b-it",
          error: json?.message || "Gagal memanggil endpoint MedGemma 2.",
        });
      }
    } catch {
      setResponse({
        ok: false,
        provider: status?.provider || "ollama",
        model: status?.model || "medgemma-2-e4b-it",
        error: "Tidak dapat terhubung ke backend Laravel.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthGuard>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153] mb-1">
              Google MedGemma 2 • Asisten Klinis Lokal
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Bot className="w-6 h-6 text-[#e03153] dark:text-[#e03153]" />
              Asisten Klinis &amp; Radiologi MedGemma 2
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Penalaran klinis bertahap dengan pemanggilan tool langsung ke data 14 Desa Kec. Jiwan, antrean Tatalaksana, skor risiko PTM/TBC, dan foto toraks.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadStatus}
              disabled={checking}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full liquid-glass text-xs font-semibold hover:bg-[#e7e9eb]/70 dark:hover:bg-slate-800 active:scale-95 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#e03153] ${checking ? "animate-spin" : ""}`} />
              <span>Cek Koneksi Model</span>
            </button>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#e03153] hover:bg-[#c82646] text-white text-xs font-bold active:scale-95 transition-all"
            >
              <span>Atur Ollama / VPS</span>
            </Link>
          </div>
        </div>

        {/* Connection Status Banner */}
        {status && (
          <div
            className={`p-4 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
              status.online && status.model_installed
                ? "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200"
                : "bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {status.online && status.model_installed ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-bold">
                  Provider: <span className="font-mono uppercase">{status.provider}</span> • Model:{" "}
                  <span className="font-mono">{status.model}</span> •{" "}
                  {status.online ? "ONLINE" : "OFFLINE"}
                </p>
                <p className="mt-0.5 opacity-90">{status.hint}</p>
              </div>
            </div>
            <span className="font-mono text-[11px] opacity-80 shrink-0">{status.base_url}</span>
          </div>
        )}

        {/* Prompt + Image Form */}
        <form
          onSubmit={handleAnalyze}
          className="p-6 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <div className="flex flex-wrap gap-2">
            {PRESET_PROMPTS.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPrompt(p)}
                className="text-[11px] px-3 py-1.5 rounded-full bg-[#e7e9eb]/60 hover:bg-[#e7e9eb] dark:bg-zinc-900/50 dark:hover:bg-zinc-800/50 text-[#171717] dark:text-white/90 border border-[#b8bcb3] dark:border-zinc-700 transition-all text-left"
              >
                <Cpu className="w-3 h-3 inline mr-1" />
                Skenario {idx + 1}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Instruksi Klinis / Pertanyaan MedGemma 2
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
              placeholder="Tulis pertanyaan klinis, nama desa, data tensi/GDS, atau instruksi analisis foto toraks..."
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-full liquid-glass hover:bg-[#e7e9eb]/70 dark:hover:bg-slate-800 text-xs font-semibold">
              <Upload className="w-3.5 h-3.5 text-[#e03153]" />
              <span>{imageFile ? imageFile.name : "Lampirkan Foto Toraks / Medis (Opsional)"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#e03153] hover:bg-[#c82646] active:scale-95 text-white text-xs font-bold transition-all shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{loading ? "MedGemma 2 Menganalisis..." : "Jalankan Agen MedGemma 2"}</span>
            </button>
          </div>
        </form>

        {/* Result & Tool Trace */}
        {response && (
          <div className="space-y-4">
            {response.tool_trace && response.tool_trace.length > 0 && (
              <div className="p-5 rounded-2xl liquid-glass border border-[#b8bcb3] dark:border-zinc-700 space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#171717] dark:text-[#e7e9eb] flex items-center gap-2">
                  <Wrench className="w-4 h-4" />
                  Jejak Pemanggilan Tool Otomatis ({response.tool_trace.length} Langkah)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {response.tool_trace.map((t, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-[11px] space-y-1"
                    >
                      <p className="font-mono font-bold text-[#171717] dark:text-[#e7e9eb]">
                        Step {t.step}: {t.tool}()
                      </p>
                      <pre className="font-mono text-[10px] text-slate-600 dark:text-slate-300 overflow-x-auto">
                        {JSON.stringify(t.result, null, 2)}
                      </pre>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="p-6 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-[#e03153]" />
                  Hasil Penalaran Klinis MedGemma 2
                </h2>
                <span className="font-mono text-[11px] text-slate-500">
                  {response.provider} • {response.model}
                </span>
              </div>
              {response.ok ? (
                <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed pt-1">
                  {response.answer}
                </div>
              ) : (
                <div className="text-xs text-rose-600 dark:text-rose-400 font-semibold pt-1">
                  {response.error}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Pengaturan Prompting & Tolok Ukur Resmi Medis (Terpadu MedGemma + Cek TBC) */}
        <div id="prompting-tbc" className="scroll-mt-24 pt-2">
          <AiPromptSettingsManager />
        </div>
      </div>
    </AuthGuard>
  );
}

