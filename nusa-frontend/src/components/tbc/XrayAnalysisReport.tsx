"use client";

import React from "react";
import { CheckCircle2, Activity, ShieldAlert, Info } from "lucide-react";

export interface HeatmapZone {
  x: number;
  y: number;
  radius?: number;
  severity: "aktif" | "suspek" | "normal" | string;
  label: string;
}

export interface XrayDetail {
  probabilitas?: {
    tb_aktif: number;
    bekas_tb: number;
    normal: number;
  };
  keparahan?: string;
  tanda_radiologi?: {
    lokasi_lesi?: string;
    infiltrat?: string;
    kavitas?: string;
    konsolidasi?: string;
    efusi_pleura?: string;
    fibrosis_kalsifikasi?: string;
    milier?: string;
  };
  kesimpulan_klinis?: string;
  heatmap_zones?: HeatmapZone[];
}

export function XrayHeatmapOverlay({
  toraksResult,
  xrayDetail,
}: {
  toraksResult: string;
  xrayDetail?: XrayDetail | null;
}) {
  const zones: HeatmapZone[] =
    xrayDetail?.heatmap_zones && xrayDetail.heatmap_zones.length > 0
      ? xrayDetail.heatmap_zones
      : toraksResult.toLowerCase().includes("aktif")
        ? [
            { x: 37, y: 30, radius: 24, severity: "aktif", label: "Infiltrat & Kavitas Apeks Kanan" },
            { x: 62, y: 38, radius: 18, severity: "suspek", label: "Corakan Atas Kiri" },
          ]
        : toraksResult.toLowerCase().includes("suspek")
          ? [{ x: 39, y: 48, radius: 22, severity: "suspek", label: "Infiltrat Minimal" }]
          : [{ x: 50, y: 48, radius: 28, severity: "normal", label: "Paru Bersih (Normal)" }];

  return (
    <div className="absolute inset-0 pointer-events-none">
      <div className="absolute inset-0 mix-blend-screen">
        {zones.map((z, idx) => {
          const isAktif = z.severity === "aktif";
          const isSuspek = z.severity === "suspek";
          const sizePx = Math.max(56, Math.min(130, (z.radius ?? 22) * 4));
          const gradient = isAktif
            ? "radial-gradient(circle, rgba(239,68,68,0.92) 0%, rgba(249,115,22,0.65) 45%, transparent 75%)"
            : isSuspek
              ? "radial-gradient(circle, rgba(245,158,11,0.85) 0%, rgba(234,179,8,0.45) 50%, transparent 75%)"
              : "radial-gradient(circle, rgba(16,185,129,0.38) 0%, rgba(14,165,233,0.18) 55%, transparent 75%)";
          return (
            <div
              key={idx}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full blur-md"
              style={{
                left: `${z.x}%`,
                top: `${z.y}%`,
                width: `${sizePx}px`,
                height: `${sizePx}px`,
                background: gradient,
              }}
            />
          );
        })}
      </div>
      {zones.map((z, idx) => {
        const isAktif = z.severity === "aktif";
        const isSuspek = z.severity === "suspek";
        return (
          <div
            key={`lbl-${idx}`}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950/80 border border-white/20 text-[9px] font-semibold text-white whitespace-nowrap shadow"
            style={{
              left: `${Math.min(78, Math.max(22, z.x))}%`,
              top: `${Math.min(82, Math.max(14, z.y))}%`,
            }}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isAktif ? "bg-rose-500 animate-pulse" : isSuspek ? "bg-amber-400" : "bg-emerald-400"
              }`}
            />
            <span>{z.label}</span>
          </div>
        );
      })}
    </div>
  );
}

const TANDA_LABELS: Array<{ key: keyof NonNullable<XrayDetail["tanda_radiologi"]>; label: string }> = [
  { key: "lokasi_lesi", label: "1. Lokasi Lesi" },
  { key: "infiltrat", label: "2. Infiltrat" },
  { key: "kavitas", label: "3. Kavitas / Rongga" },
  { key: "konsolidasi", label: "4. Konsolidasi" },
  { key: "efusi_pleura", label: "5. Efusi Pleura" },
  { key: "fibrosis_kalsifikasi", label: "6. Fibrosis / Bekas TBC" },
  { key: "milier", label: "7. Pola Milier" },
];

export function XrayStructuredReport({
  findings,
  xrayDetail,
  compact = false,
}: {
  findings: string[];
  xrayDetail?: XrayDetail | null;
  compact?: boolean;
}) {
  const prob = xrayDetail?.probabilitas;
  const tanda = xrayDetail?.tanda_radiologi;

  return (
    <div className="space-y-3 text-xs">
      {/* Probabilitas & Tingkat Keparahan */}
      {prob && (
        <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-sky-600" />
              Probabilitas &amp; Klasifikasi AI
            </span>
            {xrayDetail?.keparahan && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200">
                Keparahan: {xrayDetail.keparahan}
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-800/50">
              <span className="block text-[10px] text-rose-700 dark:text-rose-300 font-semibold">TBC Aktif</span>
              <span className="font-mono font-extrabold text-rose-900 dark:text-rose-100">{prob.tb_aktif}%</span>
            </div>
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/50">
              <span className="block text-[10px] text-amber-700 dark:text-amber-300 font-semibold">Bekas TBC</span>
              <span className="font-mono font-extrabold text-amber-900 dark:text-amber-100">{prob.bekas_tb}%</span>
            </div>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50">
              <span className="block text-[10px] text-emerald-700 dark:text-emerald-300 font-semibold">Normal</span>
              <span className="font-mono font-extrabold text-emerald-900 dark:text-emerald-100">{prob.normal}%</span>
            </div>
          </div>
          {xrayDetail?.kesimpulan_klinis && (
            <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
              <strong>Kesimpulan Radiologi:</strong> {xrayDetail.kesimpulan_klinis}
            </p>
          )}
        </div>
      )}

      {/* Temuan Zona Paru */}
      {findings.length > 0 && (
        <div className="space-y-1.5">
          <p className="font-bold text-slate-800 dark:text-slate-200">Temuan Zona Paru:</p>
          <ul className="space-y-1.5">
            {findings.map((f, idx) => (
              <li key={idx} className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 7 Tanda Khas Dokter Paru */}
      {tanda && !compact && (
        <div className="p-3 rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2">
          <p className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-sky-600" />
            7 Parameter Pembacaan X-Ray Dokter Paru
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
            {TANDA_LABELS.map(({ key, label }) => {
              const val = tanda[key];
              if (!val) return null;
              return (
                <div
                  key={key}
                  className="p-2 rounded-lg bg-white dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800"
                >
                  <span className="block font-bold text-sky-900 dark:text-sky-200">{label}</span>
                  <span className="text-slate-600 dark:text-slate-300 leading-snug">{val}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <p className="flex items-start gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sky-600" />
        <span>AI berfungsi sebagai alat bantu skrining awal radiologi; keputusan diagnosis dan terapi OAT tetap ditentukan oleh dokter / petugas medis.</span>
      </p>
    </div>
  );
}
