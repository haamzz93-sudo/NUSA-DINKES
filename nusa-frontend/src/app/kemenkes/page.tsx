"use client";

import { useEffect, useState } from "react";
import { Building2, CheckCircle2, AlertTriangle, Activity, Stethoscope, Database } from "lucide-react";
import { AuthGuard } from "@/components/AuthGuard";
import { fetchApi } from "@/lib/api";
import JiwanMap from "@/components/gis/JiwanMap";

interface TbcSummary {
  total_scanned: number;
  suspect_or_active: number;
  normal: number;
}

export default function KemenkesPanelPage() {
  const [tbcSummary, setTbcSummary] = useState<TbcSummary>({
    total_scanned: 4,
    suspect_or_active: 3,
    normal: 1,
  });
  const [fhirMode, setFhirMode] = useState("BRIDGE_SANDBOX");
  const [totalSynced, setTotalSynced] = useState(2);

  useEffect(() => {
    fetchApi<{ summary: TbcSummary }>("/tbc").then((res) => {
      if (res?.summary) setTbcSummary(res.summary);
    });
    fetchApi<{ connection: { mode: string }; metrics: { total_synced: number } }>("/satusehat/status").then(
      (res) => {
        if (res?.connection?.mode) setFhirMode(res.connection.mode);
        if (res?.metrics?.total_synced !== undefined) setTotalSynced(res.metrics.total_synced);
      }
    );
  }, []);

  return (
    <AuthGuard requiredRole={["admin", "kemenkes"]}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Welcome Header */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-center space-y-1">
          <span className="inline-block px-3 py-0.5 rounded-full bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 text-[11px] font-bold">
            Kementerian Kesehatan RI • Panel Monev Terpadu
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Monitoring Nasional Program CKG, TBC &amp; Interoperabilitas SATUSEHAT
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Wilayah Binaan: Kabupaten Madiun (Puskesmas Jiwan • IHS: 1000122846)
          </p>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-sky-600 text-white shadow-md space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-sky-100 font-medium">Peserta Skrining CKG</span>
              <Activity className="w-5 h-5 text-sky-200" />
            </div>
            <p className="text-3xl font-bold font-mono">449.035</p>
            <p className="text-[11px] text-sky-100">26 Puskesmas Kab. Madiun</p>
          </div>

          <div className="p-5 rounded-2xl bg-amber-500 text-white shadow-md space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-amber-50 font-medium">Perlu Tatalaksana (Care Gap)</span>
              <AlertTriangle className="w-5 h-5 text-amber-100" />
            </div>
            <p className="text-3xl font-bold font-mono">308.252</p>
            <p className="text-[11px] text-amber-50">Tercatat: 25.229 (8.2%)</p>
          </div>

          <div className="p-5 rounded-2xl bg-rose-600 text-white shadow-md space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-rose-100 font-medium">Scan Toraks TBC (Aktif/Suspek)</span>
              <Stethoscope className="w-5 h-5 text-rose-200" />
            </div>
            <p className="text-3xl font-bold font-mono">
              {tbcSummary.suspect_or_active} <span className="text-sm font-normal">/ {tbcSummary.total_scanned}</span>
            </p>
            <p className="text-[11px] text-rose-100">Terverifikasi AI Radiologi</p>
          </div>

          <div className="p-5 rounded-2xl bg-emerald-600 text-white shadow-md space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-emerald-100 font-medium">Kepatuhan HL7 FHIR</span>
              <Database className="w-5 h-5 text-emerald-200" />
            </div>
            <p className="text-2xl font-bold font-mono">{fhirMode}</p>
            <p className="text-[11px] text-emerald-100">{totalSynced} Bundle Tersinkronisasi</p>
          </div>
        </div>

        {/* Cascade Tatalaksana & Verification */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-sky-600" />
              Cascade Evaluasi Program Prioritas (Kemenkes)
            </h2>
            <div className="space-y-3 text-xs">
              {[
                { label: "Total Peserta Skrining CKG", val: "449.035", pct: "100%", color: "bg-sky-600" },
                { label: "Teridentifikasi Perlu Tatalaksana", val: "308.252", pct: "68.7%", color: "bg-amber-500" },
                { label: "Tercatat Pencatatan Tatalaksana", val: "25.229", pct: "8.2%", color: "bg-emerald-600" },
                { label: "Selesai Tertatalaksana Penuh", val: "11.693", pct: "3.8%", color: "bg-indigo-600" },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between font-medium">
                    <span className="text-slate-700 dark:text-slate-300">{row.label}</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {row.val} ({row.pct})
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className={`h-full ${row.color}`} style={{ width: row.pct }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-[11px] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <span className="text-slate-700 dark:text-slate-300">
                Data dipantau langsung oleh Verifikator Kemenkes RI untuk menurunkan kesenjangan tatalaksana (*care gap*) di Kabupaten Madiun.
              </span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <JiwanMap />
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
