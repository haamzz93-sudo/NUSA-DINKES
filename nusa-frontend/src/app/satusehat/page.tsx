"use client";

import { AuthGuard } from '@/components/AuthGuard';
import { useEffect, useState } from "react";
import {
  Database,
  ShieldCheck,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Server,
  KeyRound,
  RefreshCw,
  ExternalLink,
  FolderSync,
  Bot,
  FileSpreadsheet,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { fetchApi } from "@/lib/api";
import { notifyIsland } from "@/lib/island";

interface MedGemmaAuditLog {
  id: string;
  timestamp: string;
  actor: string;
  provider: string;
  model: string;
  endpoint: string;
  http_status: number | null;
  duration_ms: number;
  status: string;
  tools_called: string[];
  tool_trace: Array<{ step: number; tool: string; args: Record<string, unknown>; result: Record<string, unknown> }>;
  prompt_preview: string;
  error?: string | null;
}

interface AsikSyncEntry {
  filename: string;
  sha256: string;
  group: string;
  villages_updated: number;
  source: string;
  synced_at: string;
}

interface SyncLog {
  id: number;
  patient_name: string | null;
  resource_type: string;
  resource_id: string;
  sync_direction: "PULL" | "PUSH";
  status: string;
  payload_summary: Record<string, unknown>;
  synced_at: string;
}

interface SatuSehatStatusResponse {
  connection: {
    faskes: string;
    ihs_org_id: string;
    configured?: boolean;
    mode: string;
    fhir_base_url: string;
  };
  metrics: {
    total_synced: number;
    failed_count?: number;
    pull_count: number;
    push_count: number;
  };
  db_proof?: {
    driver: string;
    villages_count: number;
    total_ckg_screened: number;
    total_dm_cases: number;
    total_ht_cases: number;
    patients_count: number;
    screenings_count: number;
    tatalaksana_count: number;
    tbc_count: number;
    latest_patient?: {
      nik: string;
      name: string;
      village_name: string;
      updated_at: string;
    } | null;
  };
  logs: SyncLog[];
}

const INITIAL_STATUS: SatuSehatStatusResponse = {
  connection: {
    faskes: "Puskesmas Jiwan",
    ihs_org_id: "1000122846",
    configured: false,
    mode: "UNCONFIGURED",
    fhir_base_url: "https://api-satusehat.kemkes.go.id/fhir-r4/v1",
  },
  metrics: {
    total_synced: 0,
    failed_count: 0,
    pull_count: 0,
    push_count: 0,
  },
  logs: [],
};

export default function SatuSehatPage() {
  const [data, setData] = useState<SatuSehatStatusResponse>(INITIAL_STATUS);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncingNow, setIsSyncingNow] = useState(false);
  const [isAgentRunning, setIsAgentRunning] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"fhir" | "ai_agent" | "asik_excel">("fhir");
  const [aiLogs, setAiLogs] = useState<MedGemmaAuditLog[]>([]);
  const [asikLogs, setAsikLogs] = useState<AsikSyncEntry[]>([]);
  const [helperBusy, setHelperBusy] = useState(false);
  const [helperInfo, setHelperInfo] = useState<{ state: string; message: string; files?: string[] } | null>(null);
  const [uploadingExcel, setUploadingExcel] = useState(false);

  const loadStatus = async () => {
    setIsRefreshing(true);
    const [res, aiRes, asikRes] = await Promise.all([
      fetchApi<SatuSehatStatusResponse>("/satusehat/status"),
      fetchApi<{ logs: MedGemmaAuditLog[] }>("/medgemma/logs"),
      fetchApi<{ history: AsikSyncEntry[] }>("/import/asik-status"),
    ]);
    if (res) setData(res);
    if (aiRes?.logs) setAiLogs(aiRes.logs);
    if (asikRes?.history) setAsikLogs(asikRes.history);
    setIsRefreshing(false);
  };

  const handleLaunchAsikBrowserAgent = async () => {
    const isRemoteHost =
      typeof window !== "undefined" && !["localhost", "127.0.0.1"].includes(window.location.hostname);

    if (isRemoteHost) {
      window.location.href = "nusa-asik://sync";
      setHelperBusy(true);
      setHelperInfo({
        state: "CLOUD_MODE",
        message:
          "Membuka Agen Chrome/Edge ASIK di laptop Anda (nusa-asik://sync). Klik 'Open' pada popup browser. Status progres akan tersinkron otomatis di sini sampai selesai masuk ke MySQL VPS.",
      });
      let remotePolls = 0;
      const remoteTimer = setInterval(async () => {
        remotePolls += 1;
        const st = await fetchApi<{ state: string; message: string; files?: string[] }>("/import/asik-helper-status");
        if (st && st.state && !["IDLE", "CLOUD_MODE"].includes(st.state)) {
          setHelperInfo(st);
          if (["COMPLETED", "ERROR", "TIMEOUT"].includes(st.state) || remotePolls > 120) {
            clearInterval(remoteTimer);
            setHelperBusy(false);
            if (st.state === "COMPLETED") {
              await loadStatus();
              setActiveTab("asik_excel");
            }
          }
        } else if (remotePolls > 120) {
          clearInterval(remoteTimer);
          setHelperBusy(false);
        }
      }, 3000);
      return;
    }

    setHelperBusy(true);
    setHelperInfo({
      state: "STARTING",
      message: "Membuka jendela Chrome ke sehatindonesiaku.kemkes.go.id/laporan-ckg...",
    });
    const res = await fetchApi<{ message?: string; headless_vps?: boolean }>("/import/launch-asik-helper", { method: "POST" });
    if (!res) {
      setHelperInfo({ state: "ERROR", message: "Gagal meluncurkan Agen Chrome lokal." });
      setHelperBusy(false);
      return;
    }
    if (res.headless_vps) {
      if (typeof window !== "undefined") {
        window.location.href = "nusa-asik://sync";
      }
      setHelperInfo({
        state: "CLOUD_MODE",
        message:
          "Memanggil Agen Chrome ASIK di laptop Anda (nusa-asik://sync). Jika tidak muncul otomatis, jalankan 1x Install-Protocol-Agen-ASIK.bat atau double-click Sync-ASIK-ke-VPS.bat di laptop, atau unggah file lewat tombol Upload Excel / JSON.",
      });
      setHelperBusy(false);
      return;
    }

    let polls = 0;
    const timer = setInterval(async () => {
      polls += 1;
      const st = await fetchApi<{ state: string; message: string; files?: string[] }>("/import/asik-helper-status");
      if (st) {
        setHelperInfo(st);
        if (["COMPLETED", "ERROR", "TIMEOUT"].includes(st.state) || polls > 80) {
          clearInterval(timer);
          setHelperBusy(false);
          if (st.state === "COMPLETED") {
            await loadStatus();
            setActiveTab("asik_excel");
          }
        }
      }
    }, 2500);
  };

  const handleDirectUploadExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingExcel(true);
    setSyncNotice(null);
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";
    const token = typeof window !== "undefined" ? localStorage.getItem("nusa_token") : null;
    const formData = new FormData();
    formData.append("file", file);
    const isJson = file.name.toLowerCase().endsWith(".json");
    const endpoint = isJson ? "/import/tatalaksana-json" : "/import/asik-excel";
    try {
      const res = await fetch(`${apiBase}${endpoint}`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setSyncNotice({
          ok: true,
          text: isJson
            ? `Berhasil impor ${file.name} (${json?.result?.upserted ?? 0} pasien Tatalaksana diperbarui).`
            : `Berhasil impor ${file.name} (${json?.result?.villages_updated ?? 0} desa diperbarui).`,
        });
        await loadStatus();
        setActiveTab("asik_excel");
      } else {
        setSyncNotice({
          ok: false,
          text: json?.error || json?.message || "Gagal mengimpor file ASIK.",
        });
      }
    } catch {
      setSyncNotice({ ok: false, text: "Gagal mengunggah file ke server." });
    }
    setUploadingExcel(false);
  };

  const handleSyncNow = async () => {
    setIsSyncingNow(true);
    setSyncNotice(null);
    const res = await fetchApi<{
      message?: string;
      result?: { ok?: boolean; mode?: string; http_status?: number | null; fetched_count?: number; error?: string };
    }>("/satusehat/sync-now", { method: "POST" });

    if (res?.result?.ok) {
      setSyncNotice({
        ok: true,
        text: `LIVE_FHIR HTTP ${res.result.http_status}: Berhasil menarik ${res.result.fetched_count ?? 0} Observation dari SATUSEHAT.`,
      });
      notifyIsland({
        status: "success",
        title: "SATUSEHAT Sinkron",
        message: `HTTP ${res.result.http_status} • ${res.result.fetched_count ?? 0} Observation ditarik`,
        important: true,
        href: "/satusehat",
      });
    } else {
      const errMsg =
        res?.result?.error ||
        res?.message ||
        "Gagal menghubungi SATUSEHAT. Pastikan CLIENT_ID & CLIENT_SECRET terisi di /admin.";
      setSyncNotice({
        ok: false,
        text: errMsg,
      });
      notifyIsland({
        status: "error",
        title: "Sinkronisasi SATUSEHAT Gagal",
        message: errMsg,
        important: true,
        href: "/satusehat",
      });
    }
    await loadStatus();
    setIsSyncingNow(false);
  };

  const handleAgentSyncAll = async () => {
    setIsAgentRunning(true);
    setSyncNotice(null);
    const [fhirRes, asikRes] = await Promise.all([
      fetchApi<{
        message?: string;
        result?: { ok?: boolean; http_status?: number | null; fetched_count?: number; error?: string };
      }>("/satusehat/sync-now", { method: "POST" }),
      fetchApi<{
        message?: string;
        result?: { ok?: boolean; scanned_files?: number; imported_count?: number; skipped_count?: number };
      }>("/import/asik-excel", { method: "POST" }),
    ]);

    const fhirMsg = fhirRes?.result?.ok
      ? `SATUSEHAT LIVE_FHIR HTTP ${fhirRes.result.http_status} (${fhirRes.result.fetched_count ?? 0} Observation)`
      : `SATUSEHAT gagal (${fhirRes?.result?.error || "cek kredensial"})`;
    const asikMsg = asikRes?.result
      ? `ASIK Drive/Downloads (${asikRes.result.scanned_files ?? 0} file dipindai, ${asikRes.result.imported_count ?? 0} baru diimpor)`
      : "ASIK sync gagal";

    setSyncNotice({
      ok: Boolean(fhirRes?.result?.ok && asikRes?.result?.ok),
      text: `Agent Sync selesai — ${fhirMsg} • ${asikMsg}.`,
    });
    await loadStatus();
    setIsAgentRunning(false);
  };

  useEffect(() => {
    loadStatus();
  }, []);

  return (
    <AuthGuard>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153] mb-1">
            HL7 FHIR R4 • IHS Org: {data.connection.ihs_org_id}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171717] dark:text-white">
            Jembatan Sinkronisasi SATUSEHAT Kemenkes
          </h1>
          <p className="text-xs text-[#7a868c] dark:text-zinc-400 mt-1">
            Pemantauan pertukaran data dua arah (GET riwayat &amp; PUSH hasil skrining) agar petugas Puskesmas Jiwan tidak input dobel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleAgentSyncAll}
            disabled={isAgentRunning}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#171717] hover:bg-[#2a2c30] active:scale-95 text-white text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-60"
          >
            <ShieldCheck className={`w-4 h-4 text-[#e03153] ${isAgentRunning ? "animate-pulse" : ""}`} />
            <span>{isAgentRunning ? "Agent Menarik Semua..." : "Jalankan Agent Sync"}</span>
          </button>
          <button
            onClick={handleSyncNow}
            disabled={isSyncingNow}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#e03153] hover:bg-[#c82646] active:scale-95 text-white text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-60"
          >
            <Database className={`w-4 h-4 ${isSyncingNow ? "animate-pulse" : ""}`} />
            <span>{isSyncingNow ? "Menghubungi..." : "Tarik Data (Delta Sync)"}</span>
          </button>
          <button
            onClick={loadStatus}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-xl bg-white/80 dark:bg-zinc-900/80 border border-[#b8bcb3]/70 dark:border-zinc-700 text-xs font-bold text-[#171717] dark:text-white hover:border-[#e03153] active:scale-95 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 text-[#7a868c] ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Muat Ulang</span>
          </button>
        </div>
      </div>

      {syncNotice && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-start justify-between gap-3 ${
            syncNotice.ok
              ? "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200"
              : "bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200"
          }`}
        >
          <div className="flex items-start gap-2">
            {syncNotice.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{syncNotice.text}</span>
          </div>
          {!syncNotice.ok && (
            <Link href="/admin" className="shrink-0 font-bold underline">
              Isi di Admin .env
            </Link>
          )}
        </div>
      )}

      {/* Connection Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_16px_38px_-16px_rgba(23,23,23,0.12)] space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#7a868c]">
            <Server className="w-4 h-4 text-[#e03153]" />
            <span>Identitas Faskes Terdaftar</span>
          </div>
          <p className="text-lg font-extrabold text-[#171717] dark:text-white">{data.connection.faskes}</p>
          <p className="text-[11px] font-mono text-[#7a868c] break-all">{data.connection.fhir_base_url}</p>
        </div>

        <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_16px_38px_-16px_rgba(23,23,23,0.12)] space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#7a868c]">
            <KeyRound className="w-4 h-4 text-[#e03153]" />
            <span>Mode Koneksi OAuth 2.0</span>
          </div>
          <p
            className={`text-lg font-extrabold font-mono ${
              data.connection.mode === "LIVE_FHIR"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-amber-600 dark:text-amber-400"
            }`}
          >
            {data.connection.mode}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {data.connection.mode === "LIVE_FHIR"
              ? "Terhubung langsung dengan OAuth 2.0 SATUSEHAT Kemenkes."
              : "Wajib isi SATUSEHAT_CLIENT_ID & SATUSEHAT_CLIENT_SECRET di .env / Admin."}
          </p>
        </div>

        <div className="p-5 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
            <ShieldCheck className="w-4 h-4 text-[#e03153]" />
            <span>Total Transaksi FHIR</span>
          </div>
          <p className="text-lg font-extrabold font-mono text-slate-900 dark:text-white">
            {data.metrics.total_synced} Bundle
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            GET (Pull): {data.metrics.pull_count} • PUSH (Kirim): {data.metrics.push_count}
          </p>
        </div>
      </div>

      {/* Quick Source Access (Protected behind Staff Login) */}
      <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_16px_38px_-16px_rgba(23,23,23,0.12)] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-[#171717] dark:text-white flex items-center gap-2">
            <FolderSync className="w-4 h-4 text-[#e03153]" />
            <span>Akses Sumber Data Puskesmas Jiwan (SehatIndonesiaku &amp; Google Drive)</span>
          </h2>
          <p className="text-xs text-[#7a868c] dark:text-zinc-400">
            Unduh laporan CKG ke <code>Downloads</code> atau unggah ke folder <code>ASIK_NUSA_JIWAN</code>, lalu klik <strong>Jalankan Agent Sync</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#171717] hover:bg-[#2a2c30] text-white text-xs font-bold transition-all active:scale-95 shadow-sm">
            <Upload className={`w-3.5 h-3.5 text-[#e03153] ${uploadingExcel ? "animate-bounce" : ""}`} />
            <span>{uploadingExcel ? "Mengimpor..." : "Upload Excel / JSON"}</span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv,.json"
              className="hidden"
              disabled={uploadingExcel}
              onChange={handleDirectUploadExcel}
            />
          </label>
          <button
            type="button"
            onClick={handleLaunchAsikBrowserAgent}
            disabled={helperBusy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#e03153] hover:bg-[#c82646] disabled:opacity-60 text-white text-xs font-bold transition-all active:scale-95 shadow-sm cursor-pointer"
          >
            <Bot className={`w-3.5 h-3.5 ${helperBusy ? "animate-bounce" : ""}`} />
            <span>{helperBusy ? "Menunggu..." : "Agen Chrome ASIK"}</span>
          </button>
          <a
            href="https://sehatindonesiaku.kemkes.go.id/laporan-ckg"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/85 hover:bg-white dark:bg-zinc-800 text-[#171717] dark:text-white border border-[#b8bcb3]/70 dark:border-zinc-700 text-xs font-semibold transition-all active:scale-95"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#7a868c]" />
            <span>Laporan CKG</span>
          </a>
          <a
            href="https://drive.google.com/drive/folders/1F77pbVt-FoIUIIhjCYwbg7FS9AK8Mrdy"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/85 hover:bg-white dark:bg-zinc-800 text-[#171717] dark:text-white border border-[#b8bcb3]/70 dark:border-zinc-700 text-xs font-semibold transition-all active:scale-95"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#7a868c]" />
            <span>Google Drive</span>
          </a>
        </div>
      </div>

      {helperInfo && (
        <div
          className={`p-4 rounded-2xl border text-xs flex flex-col gap-1 ${
            helperInfo.state === "COMPLETED"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200"
              : helperInfo.state === "ERROR" || helperInfo.state === "TIMEOUT"
              ? "bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200"
              : "bg-[#e7e9eb]/60 border-[#b8bcb3] text-[#171717] dark:bg-zinc-900/40 dark:border-zinc-700 dark:text-white/90"
          }`}
        >
          <div className="font-bold flex items-center gap-2">
            <Bot className="w-4 h-4 shrink-0" />
            <span>Status Agen Chrome ASIK: {helperInfo.state}</span>
          </div>
          <p>{helperInfo.message}</p>
          {helperInfo.state === "CLOUD_MODE" && (
            <div className="pt-1 flex flex-wrap items-center gap-2">
              <a
                href="nusa-asik://sync"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#e03153] hover:bg-[#c82646] text-white font-bold text-[11px] transition-all"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Buka Ulang Jendela Edge/Chrome Agen (nusa-asik://sync)</span>
              </a>
            </div>
          )}
          {helperInfo.files && helperInfo.files.length > 0 && (
            <p className="font-mono text-[11px]">File diunduh: {helperInfo.files.join(", ")}</p>
          )}
        </div>
      )}

      {/* Real Database Proof & How It Works */}
      <div className="p-6 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200/70 dark:border-slate-800 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-[#e03153] dark:text-[#e03153]" />
              <span>Cara Kerja &amp; Bukti Data Masuk Database Real ({data.db_proof?.driver?.toUpperCase() || "SQLITE"})</span>
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Angka di bawah dihitung langsung dari tabel database{" "}
              <code>{data.db_proof?.driver === "mysql" ? "MySQL (nusa_sehati)" : "nusa-backend/database/database.sqlite"}</code>{" "}
              saat ini.
            </p>
          </div>
          {data.db_proof?.latest_patient && (
            <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              Pasien Terakhir: {data.db_proof.latest_patient.name} ({data.db_proof.latest_patient.nik})
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          {[
            { label: "Desa Jiwan (GIS)", val: `${data.db_proof?.villages_count ?? 14} Desa` },
            { label: "Total CKG (Excel ASIK)", val: (data.db_proof?.total_ckg_screened ?? 0).toLocaleString("id-ID") },
            { label: "Kasus DM & HT", val: `${data.db_proof?.total_dm_cases ?? 0} / ${data.db_proof?.total_ht_cases ?? 0}` },
            { label: "Pasien OCR (NIK)", val: `${data.db_proof?.patients_count ?? 0} Orang` },
            { label: "Rekam Skrining", val: `${data.db_proof?.screenings_count ?? 0} Record` },
            { label: "TBC & Tatalaksana", val: `${data.db_proof?.tbc_count ?? 0} / ${data.db_proof?.tatalaksana_count ?? 0}` },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-3 rounded-xl bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800"
            >
              <span className="text-[10px] text-slate-500 block font-semibold">{stat.label}</span>
              <span className="text-sm font-extrabold font-mono text-slate-900 dark:text-white">{stat.val}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] text-slate-600 dark:text-slate-300">
          <div className="p-3.5 rounded-xl bg-[#e7e9eb]/70 dark:bg-zinc-900/60 border border-[#b8bcb3]/70 dark:border-zinc-700/70 space-y-1">
            <p className="font-bold text-[#171717] dark:text-white/90">1. Koneksi Langsung ke SATUSEHAT Kemenkes</p>
            <p>
              Sistem memakai kunci akses resmi faskes (<code>OAuth 2.0</code>) untuk menarik &amp; mengirim data pasien langsung ke server Kemenkes tanpa input ulang. Setiap sambungan yang berhasil (<code>HTTP 200</code>) otomatis tercatat di riwayat sinkronisasi.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#e7e9eb]/70 dark:bg-zinc-900/60 border border-[#b8bcb3]/70 dark:border-zinc-700/70 space-y-1">
            <p className="font-bold text-[#171717] dark:text-white/90">2. Unduh Laporan Resmi SehatIndonesiaku (ASIK)</p>
            <p>
              Tombol <strong>Agen Chrome ASIK</strong> membuka portal resmi Kemenkes agar petugas login &amp; isi CAPTCHA sendiri, lalu file Excel CKG terbaru langsung diunduh, dicek kode anti-dobel (<code>SHA-256</code>), dan otomatis memperbarui <strong>Dashboard &amp; Peta GIS 14 Desa</strong>.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60 space-y-1">
            <p className="font-bold text-emerald-950 dark:text-emerald-200">3. Bukti Data Asli (Bukan Simulasi)</p>
            <p>
              Petugas &amp; pemeriksa bisa mengecek 3 bukti nyata di bawah: <strong>Log FHIR SATUSEHAT</strong> (bukti sambungan Kemenkes), <strong>Bukti AI Agent MedGemma 2</strong> (catatan waktu &amp; analisis AI), dan <strong>Bukti Excel ASIK</strong> (nama file &amp; kode unik file yang masuk database).
            </p>
          </div>
        </div>
      </div>

      {/* Audit Log Tabs (FHIR, MedGemma 2 AI Agent, ASIK Excel) */}
      <div className="p-6 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("fhir")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                activeTab === "fhir"
                  ? "bg-[#e03153] text-white shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-[#e7e9eb]/70"
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Log FHIR SATUSEHAT ({data.logs.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("ai_agent")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                activeTab === "ai_agent"
                  ? "bg-[#e03153] text-white shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-[#e7e9eb]/70"
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Bukti AI Agent MedGemma 2 ({aiLogs.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("asik_excel")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                activeTab === "asik_excel"
                  ? "bg-[#e03153] text-white shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-[#e7e9eb]/70"
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Bukti Excel ASIK ({asikLogs.length})</span>
            </button>
          </div>
          {activeTab === "ai_agent" && (
            <Link
              href="/medgemma"
              className="text-xs font-bold text-[#e03153] dark:text-[#e03153] hover:underline"
            >
              Uji MedGemma 2 Sekarang →
            </Link>
          )}
        </div>

        {activeTab === "fhir" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-3 px-4">Arah</th>
                  <th className="py-3 px-4">Resource FHIR</th>
                  <th className="py-3 px-4">Resource ID</th>
                  <th className="py-3 px-4">Pasien</th>
                  <th className="py-3 px-4">Ringkasan Payload</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                {data.logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      {log.sync_direction === "PULL" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#e7e9eb] text-[#171717] dark:bg-zinc-900 dark:text-[#e7e9eb] text-[10px] font-bold">
                          <ArrowDownLeft className="w-3 h-3" /> GET
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 text-[10px] font-bold">
                          <ArrowUpRight className="w-3 h-3" /> PUSH
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{log.resource_type}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      {log.resource_id}
                    </td>
                    <td className="py-3 px-4 text-slate-800 dark:text-slate-200">{log.patient_name || "-"}</td>
                    <td className="py-3 px-4 font-mono text-[10px] text-slate-500 max-w-xs truncate">
                      {JSON.stringify(log.payload_summary)}
                    </td>
                    <td className="py-3 px-4">
                      {log.status === "SUCCESS" ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {log.status}
                        </span>
                      ) : log.status === "SKIPPED" || log.status === "NOT_FOUND" ? (
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                          <Clock className="w-3.5 h-3.5" /> {log.status}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold">
                          <XCircle className="w-3.5 h-3.5" /> {log.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "ai_agent" && (
          <div className="space-y-3">
            {aiLogs.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Belum ada log eksekusi MedGemma 2. Jalankan skenario di{" "}
                <Link href="/medgemma" className="text-[#e03153] font-bold underline">
                  MedGemma 2 AI Agent
                </Link>{" "}
                untuk melihat bukti pemanggilan tool SQLite/FHIR secara live.
              </div>
            ) : (
              aiLogs.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.status === "LIVE_AI_VERIFIED"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                        }`}
                      >
                        {item.status} • HTTP {item.http_status ?? "-"}
                      </span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                        {item.provider} / {item.model}
                      </span>
                      <span className="text-slate-500">({item.duration_ms} ms)</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {item.actor} • {item.timestamp}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 font-medium">{item.prompt_preview}</p>
                  {item.tools_called.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.tools_called.map((t, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-full bg-[#e7e9eb] text-[#171717] dark:bg-zinc-900 dark:text-[#e7e9eb] font-mono text-[10px] font-bold"
                        >
                          tool: {t}()
                        </span>
                      ))}
                    </div>
                  )}
                  {item.tool_trace.length > 0 && (
                    <pre className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-[10px] text-slate-600 dark:text-slate-300 overflow-x-auto">
                      {JSON.stringify(item.tool_trace, null, 2)}
                    </pre>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "asik_excel" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-3 px-4">File Excel ASIK</th>
                  <th className="py-3 px-4">Klaster</th>
                  <th className="py-3 px-4">Desa Diperbarui</th>
                  <th className="py-3 px-4">Sumber</th>
                  <th className="py-3 px-4">SHA-256</th>
                  <th className="py-3 px-4">Waktu Sync</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                {asikLogs.map((a, idx) => (
                  <tr key={`${a.sha256}-${idx}`}>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{a.filename}</td>
                    <td className="py-3 px-4 uppercase font-mono">{a.group}</td>
                    <td className="py-3 px-4 font-mono">{a.villages_updated} Desa</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-[#e7e9eb] text-[#171717] dark:bg-zinc-900 dark:text-[#e7e9eb] text-[10px] font-bold">
                        {a.source}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[10px] text-slate-500">{a.sha256.slice(0, 14)}...</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">{a.synced_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
    </AuthGuard>
  );
}
