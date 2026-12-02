"use client";

import { AuthGuard } from '@/components/AuthGuard';
import { useEffect, useState } from "react";
import {
  Database,
  ShieldCheck,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Server,
  KeyRound,
  RefreshCw,
} from "lucide-react";
import { fetchApi } from "@/lib/api";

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
    mode: string;
    fhir_base_url: string;
  };
  metrics: {
    total_synced: number;
    pull_count: number;
    push_count: number;
  };
  logs: SyncLog[];
}

const FALLBACK_STATUS: SatuSehatStatusResponse = {
  connection: {
    faskes: "Puskesmas Jiwan",
    ihs_org_id: "1000122846",
    mode: "BRIDGE_SANDBOX",
    fhir_base_url: "https://api-satusehat.kemkes.go.id/fhir-r4/v1",
  },
  metrics: {
    total_synced: 12,
    pull_count: 5,
    push_count: 7,
  },
  logs: [
    {
      id: 1,
      patient_name: "SUMARNO",
      resource_type: "Observation",
      resource_id: "obs-jiwan-initial-001",
      sync_direction: "PUSH",
      status: "SUCCESS",
      payload_summary: { org_id: "1000122846", systolic: 135, diastolic: 85, gds: 118 },
      synced_at: "2026-11-26 21:30:00",
    },
    {
      id: 2,
      patient_name: "IVAN PANDU RAHARJO",
      resource_type: "Patient",
      resource_id: "P10920002",
      sync_direction: "PULL",
      status: "SUCCESS",
      payload_summary: { nik: "3519081110920002", mode: "BRIDGE_SANDBOX" },
      synced_at: "2026-11-26 21:45:00",
    },
  ],
};

export default function SatuSehatPage() {
  const [data, setData] = useState<SatuSehatStatusResponse>(FALLBACK_STATUS);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncingNow, setIsSyncingNow] = useState(false);

  const loadStatus = () => {
    setIsRefreshing(true);
    fetchApi<SatuSehatStatusResponse>("/satusehat/status").then((res) => {
      if (res) {
        setData(res);
      }
      setIsRefreshing(false);
    });
  };

  const handleSyncNow = async () => {
    setIsSyncingNow(true);
    await fetchApi("/satusehat/sync-now", { method: "POST" });
    await loadStatus();
    setIsSyncingNow(false);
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
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              HL7 FHIR R4 Interoperability
            </span>
            <span className="text-xs font-mono text-slate-500">IHS Org: {data.connection.ihs_org_id}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Jembatan Sinkronisasi SATUSEHAT Kemenkes
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            Pemantauan pertukaran data dua arah (GET riwayat &amp; PUSH hasil skrining baru) agar petugas Puskesmas Jiwan tidak input dobel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleSyncNow}
            disabled={isSyncingNow}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors shadow-sm"
          >
            <Database className={`w-4 h-4 ${isSyncingNow ? "animate-pulse" : ""}`} />
            <span>{isSyncingNow ? "Menarik Data..." : "Tarik Data Baru (Delta Sync)"}</span>
          </button>
          <button
            onClick={loadStatus}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl liquid-glass text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 text-teal-500 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Muat Ulang Log</span>
          </button>
        </div>
      </div>

      {/* Connection Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
            <Server className="w-4 h-4 text-teal-500" />
            <span>Identitas Faskes Terdaftar</span>
          </div>
          <p className="text-lg font-extrabold text-slate-900 dark:text-white">{data.connection.faskes}</p>
          <p className="text-[11px] font-mono text-slate-500 break-all">{data.connection.fhir_base_url}</p>
        </div>

        <div className="p-5 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
            <KeyRound className="w-4 h-4 text-emerald-500" />
            <span>Mode Koneksi OAuth 2.0</span>
          </div>
          <p className="text-lg font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
            {data.connection.mode}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Siap menerima <code>CLIENT_ID</code> &amp; <code>CLIENT_SECRET</code> di <code>.env</code> Laravel.
          </p>
        </div>

        <div className="p-5 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
            <ShieldCheck className="w-4 h-4 text-sky-500" />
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

      {/* Audit Log Table */}
      <div className="p-6 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Database className="w-4 h-4 text-teal-500" />
          Log Pertukaran Resource FHIR
        </h2>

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
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 text-[10px] font-bold">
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
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {log.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    </AuthGuard>
  );
}
