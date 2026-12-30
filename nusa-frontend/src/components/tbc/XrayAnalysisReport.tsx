"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Activity, ShieldAlert, Info, ZoomIn, ZoomOut, RotateCcw, X, Flame, Cpu, Clock, HelpCircle } from "lucide-react";

export interface AiUsageInfo {
  engine?: string;
  model?: string;
  prompt_tokens: number;
  output_tokens: number;
  total_tokens: number;
  scans_today: number;
  total_tokens_today: number;
  limits?: {
    tier: string;
    rpm: number;
    rpd: number;
    cooldown_seconds: number;
    max_image_mb: number;
  };
}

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
  ai_clinical_analysis?: string;
  heatmap_zones?: HeatmapZone[];
  cnn_model?: string;
  cnn_target_pathology?: string;
  cnn_tb_score?: number;
  cnn_top_findings?: Record<string, number>;
  gradcam_overlay_base64?: string;
}

export function XrayHeatmapOverlay({
  toraksResult,
  xrayDetail,
}: {
  toraksResult: string;
  xrayDetail?: XrayDetail | null;
}) {
  if (toraksResult.toLowerCase().includes("bukan foto rontgen")) {
    return null;
  }

  if (xrayDetail?.gradcam_overlay_base64) {
    const topLabel =
      xrayDetail.heatmap_zones?.[0]?.label ||
      `Area Fokus Paru: ${xrayDetail.cnn_target_pathology || "Infiltrat"}`;
    return (
      <div className="absolute inset-0 pointer-events-none">
        <img
          src={`data:image/png;base64,${xrayDetail.gradcam_overlay_base64}`}
          alt="Peta Fokus Area Paru"
          className="w-full h-full object-fill rounded opacity-80"
        />
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/90 text-white text-[9px] font-bold border border-white/20 shadow max-w-[68%] truncate">
          {topLabel}
        </span>
      </div>
    );
  }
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
  plainLanguage = false,
}: {
  findings: string[];
  xrayDetail?: XrayDetail | null;
  compact?: boolean;
  plainLanguage?: boolean;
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
              <Activity className="w-3.5 h-3.5 text-[#e03153]" />
              Probabilitas &amp; Klasifikasi AI
            </span>
            {xrayDetail?.keparahan && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#e7e9eb] text-[#171717] dark:bg-zinc-900 dark:text-white/90">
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
          {xrayDetail?.cnn_top_findings && Object.keys(xrayDetail.cnn_top_findings).length > 0 && (
            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-bold text-[#171717] dark:text-[#e7e9eb]">
                  {plainLanguage ? "Ringkasan Area Fokus Paru" : `Grad-CAM Piksel CNN (${xrayDetail.cnn_model || "DenseNet121"})`}
                </span>
                {typeof xrayDetail.cnn_tb_score === "number" && (
                  <span className="font-mono font-bold text-[#171717] dark:text-[#e7e9eb]">
                    Skor Lesi Paru: {xrayDetail.cnn_tb_score}%
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(xrayDetail.cnn_top_findings).map(([k, v]) => (
                  <span
                    key={k}
                    className="px-2 py-0.5 rounded-md bg-[#e7e9eb]/60 dark:bg-zinc-900/60 border border-[#b8bcb3]/70 dark:border-zinc-700/60 text-[10px] font-mono text-slate-700 dark:text-slate-200"
                  >
                    {k}: <strong>{v}%</strong>
                  </span>
                ))}
              </div>
              <div className="mt-2 p-2.5 rounded-lg bg-[#f5f6f7] dark:bg-zinc-950/60 border border-[#e7e9eb] dark:border-zinc-800 text-[10.5px] leading-relaxed text-[#4a5258] dark:text-zinc-300">
                {plainLanguage ? (
                  <>
                    <strong className="text-[#171717] dark:text-white">Arti Warna di Foto Paru Anda:</strong>{" "}
                    Bagian berwarna <span className="font-semibold text-[#e03153]">merah/kuning</span> adalah area yang
                    paling diperhatikan AI karena terlihat lebih berkabut atau lebih putih dibanding paru sehat (hijau).
                    Ini <strong>bukan vonis sakit TBC</strong> — hanya petunjuk awal agar dokter bisa memeriksa lebih
                    cepat. Kepastian tetap lewat <strong>cek dahak gratis (TCM)</strong> di Puskesmas.
                  </>
                ) : (
                  <>
                    <strong className="text-[#171717] dark:text-white">Kenapa Area Heatmap Ini Terdeteksi?</strong>{" "}
                    Warna <span className="font-semibold text-[#e03153]">merah/kuning</span> pada Grad-CAM menandai area
                    piksel rontgen yang paling memicu skor patologi{" "}
                    <strong>{xrayDetail.cnn_target_pathology || "Lung Opacity"}</strong>{" "}
                    ({typeof xrayDetail.cnn_tb_score === "number" ? `${xrayDetail.cnn_tb_score}%` : "aktivasi tinggi"}) pada
                    model <strong>DenseNet121</strong> — misalnya bercak/bayangan lebih putih dari paru normal (hijau).
                    Heatmap ini menunjukkan <em>fokus perhatian AI</em>, bukan vonis kuman TBC; konfirmasi tetap melalui{" "}
                    <strong>TCM GeneXpert</strong> &amp; <strong>Dokter Sp.P</strong>.
                  </>
                )}
              </div>
            </div>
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
            <ShieldAlert className="w-3.5 h-3.5 text-[#e03153]" />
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
                  <span className="block font-bold text-[#171717] dark:text-white/90">{label}</span>
                  <span className="text-slate-600 dark:text-slate-300 leading-snug">{val}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <p className="flex items-start gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#e03153]" />
        <span>AI berfungsi sebagai alat bantu skrining awal radiologi; keputusan diagnosis dan terapi OAT tetap ditentukan oleh dokter / petugas medis.</span>
      </p>
    </div>
  );
}

export function XrayZoomModal({
  open,
  onClose,
  imageUrl,
  patientName,
  toraksResult,
  xrayDetail,
  showHeatmap,
  onToggleHeatmap,
}: {
  open: boolean;
  onClose: () => void;
  imageUrl: string | null;
  patientName?: string;
  toraksResult?: string;
  xrayDetail?: XrayDetail | null;
  showHeatmap: boolean;
  onToggleHeatmap: () => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!open) return;
    setZoom(1);
    setPan({ x: 0, y: 0 });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !imageUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-sm flex flex-col p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <p className="text-sm font-bold">Preview &amp; Zoom Foto Rontgen Toraks</p>
          <p className="text-[11px] text-slate-300">
            {patientName ? `Pasien: ${patientName}` : "Citra Toraks"} {toraksResult ? `• ${toraksResult}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs flex items-center gap-1"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="px-2 py-1 rounded-lg bg-slate-900 border border-white/10 font-mono text-xs min-w-[54px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3.5, +(z + 0.25).toFixed(2)))}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs flex items-center gap-1"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs flex items-center gap-1"
            title="Reset Zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          {toraksResult && (
            <button
              type="button"
              onClick={onToggleHeatmap}
              className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 border ${
                showHeatmap
                  ? "bg-rose-600 border-rose-400 text-white"
                  : "bg-slate-800 border-slate-700 text-slate-200"
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Heatmap: {showHeatmap ? "ON" : "OFF"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-rose-600/80 hover:bg-rose-600 text-white"
            title="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        className="flex-1 flex items-center justify-center overflow-hidden select-none cursor-grab active:cursor-grabbing"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => {
          setDragging(true);
          setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
        }}
        onMouseMove={(e) => {
          if (!dragging) return;
          setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
        }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
      >
        <div
          className="relative transition-transform duration-75"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          <img
            src={imageUrl}
            alt="Zoom Foto Toraks"
            draggable={false}
            className="max-h-[78vh] max-w-[90vw] object-contain rounded-lg shadow-2xl"
          />
          {toraksResult && showHeatmap && (
            <XrayHeatmapOverlay toraksResult={toraksResult} xrayDetail={xrayDetail} />
          )}
        </div>
      </div>
    </div>
  );
}

export function AiQuotaStrip({
  aiUsage,
  cooldownSec,
}: {
  aiUsage: AiUsageInfo | null;
  cooldownSec: number;
}) {
  const rpm = aiUsage?.limits?.rpm ?? 15;
  const rpd = aiUsage?.limits?.rpd ?? 250;
  const maxMb = aiUsage?.limits?.max_image_mb ?? 5;
  const cooldown = aiUsage?.limits?.cooldown_seconds ?? 10;
  const scansToday = aiUsage?.scans_today ?? 0;
  const pct = Math.min(100, Math.round((scansToday / rpd) * 100));
  const barColor =
    pct >= 85 ? "bg-rose-500" : pct >= 60 ? "bg-amber-500" : "bg-[#e03153] dark:bg-[#e03153]";

  return (
    <div className="p-3 rounded-xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700/80 text-[11px] space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200">
          <Cpu className="w-3.5 h-3.5 text-[#e03153] dark:text-[#e03153]" />
          <span>Kuota &amp; Pemakaian AI Harian</span>
        </span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] font-bold text-slate-600 dark:text-slate-300">
            {scansToday}/{rpd} scan ({pct}%)
          </span>
          {cooldownSec > 0 ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-mono font-bold text-[10px]">
              <Clock className="w-3 h-3" />
              Jeda: {cooldownSec} dtk
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold text-[10px]">
              Siap Scan
            </span>
          )}
        </div>
      </div>

      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${Math.max(scansToday > 0 ? 3 : 0, pct)}%` }}
        />
      </div>

      {aiUsage ? (
        <p className="font-mono text-[10px] text-slate-600 dark:text-slate-300">
          Token scan ini: <strong>{aiUsage.total_tokens.toLocaleString("id-ID")}</strong> (Prompt {aiUsage.prompt_tokens} + Output {aiUsage.output_tokens}) • Total hari ini:{" "}
          <strong>{aiUsage.total_tokens_today.toLocaleString("id-ID")}</strong> token
        </p>
      ) : (
        <p className="text-[10px] text-slate-600 dark:text-slate-400">
          Batas: maks <strong>{rpm} scan/menit</strong>, <strong>{rpd} scan/hari</strong>, jeda <strong>{cooldown} detik</strong>, foto maks <strong>{maxMb} MB</strong> (JPG/PNG).
        </p>
      )}
    </div>
  );
}

export function TbcWorkflowDisclaimer() {
  return (
    <div className="p-4 rounded-2xl bg-[#e7e9eb]/70 dark:bg-zinc-900/30 border border-[#b8bcb3]/80 dark:border-zinc-700/60 space-y-2.5 text-xs">
      <div className="flex items-center gap-2 font-bold text-[#171717] dark:text-white/90">
        <HelpCircle className="w-4 h-4 text-[#e03153] dark:text-[#e03153] shrink-0" />
        <span>Cara Kerja AI &amp; Disclaimer Medis (Untuk Pengunjung / Pasien)</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px] text-slate-700 dark:text-slate-300">
        <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-[#e7e9eb] dark:border-slate-800">
          <p className="font-bold text-slate-900 dark:text-white">1. Cek Keaslian Foto Rontgen</p>
          <p className="mt-0.5 leading-relaxed">
            Saat foto diunggah, AI memeriksa apakah gambar benar-benar foto rontgen dada (PA/AP). Foto bukan rontgen (poster, wajah, logo) otomatis ditolak.
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-[#e7e9eb] dark:border-slate-800">
          <p className="font-bold text-slate-900 dark:text-white">2. Pembacaan 7 Parameter Paru</p>
          <p className="mt-0.5 leading-relaxed">
            Sistem memeriksa bercak (infiltrat), rongga (kavitas), dan gejala klinis secara terstruktur, lalu menandai area fokus pada foto rontgen paru.
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-[#e7e9eb] dark:border-slate-800">
          <p className="font-bold text-slate-900 dark:text-white">3. Verifikasi Dokter &amp; Peta GIS</p>
          <p className="mt-0.5 leading-relaxed">
            Hasil scan masuk ke antrean Dokter Spesialis Paru RS untuk diverifikasi (<em>Sesuai / Belum Sesuai</em>) sebelum dipetakan ke Peta Sebaran TBC Kab. Madiun.
          </p>
        </div>
      </div>
      <p className="text-[11px] text-amber-900 dark:text-amber-200 bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 rounded-xl px-3 py-2 leading-relaxed">
        <strong>Disclaimer Medis:</strong> Hasil AI ini berfungsi sebagai <strong>alat bantu skrining awal</strong>, bukan diagnosis medis final. Kepastian diagnosis TBC dan pemberian obat (OAT) tetap ditentukan oleh Dokter &amp; pemeriksaan dahak TCM (GeneXpert) di Puskesmas/RS.
      </p>
    </div>
  );
}

export async function compressImageForAi(
  file: File,
  maxDim = 1280,
  quality = 0.85
): Promise<{ base64: string; mime: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas context unavailable"));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
      resolve({ base64, mime: "image/jpeg" });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image load failed"));
    };
    img.src = url;
  });
}

/**
 * Cleanly formats AI clinical text from Gemini / MedGemma 2 by stripping raw
 * markdown asterisks, separating numbered items into crisp rows, and rendering
 * source/disclaimer notes as subtle footnotes (zero raw AI-slop text blob).
 */
export function FormattedClinicalNote({ text }: { text: string }) {
  const cleanText = text
    .replace(/\*\*/g, "")
    .replace(/\r\n/g, "\n")
    .trim();

  if (!cleanText) return null;

  const lines = cleanText
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const introLines: string[] = [];
  const numberedItems: Array<{ num: string; body: string }> = [];
  const footnotes: string[] = [];

  for (const line of lines) {
    const isFootnote =
      /^\*?(sumber data|peringatan|catatan|disclaimer)/i.test(line) ||
      (/^\*[^*]+\*$/.test(line) && line.length > 12);

    if (isFootnote) {
      footnotes.push(line.replace(/^\*+|\*+$/g, "").trim());
      continue;
    }

    const match = line.match(/^(\d+)[.)]\s+(.+)$/);
    if (match) {
      numberedItems.push({ num: match[1], body: match[2].replace(/\*/g, "").trim() });
      continue;
    }

    if (numberedItems.length === 0) {
      introLines.push(line.replace(/\*/g, "").trim());
    } else {
      footnotes.push(line.replace(/^\*+|\*+$/g, "").trim());
    }
  }

  // Fallback: if LLM put numbered points on one line ("... 1. ... 2. ...")
  if (numberedItems.length === 0 && /\s1\.\s/.test(cleanText)) {
    const parts = cleanText.split(/\s(?=\d+\.\s)/);
    const intro = parts.shift()?.replace(/\*/g, "").trim();
    if (intro) {
      introLines.length = 0;
      introLines.push(intro);
    }
    for (const part of parts) {
      const m = part.match(/^(\d+)\.\s+([\s\S]+)$/);
      if (m) {
        const splitFoot = m[2].split(/\*(?=Sumber data|Peringatan)/i);
        numberedItems.push({ num: m[1], body: splitFoot[0].replace(/\*/g, "").trim() });
        for (const f of splitFoot.slice(1)) {
          const cleanFoot = f.replace(/\*+/g, "").trim();
          if (cleanFoot) footnotes.push(cleanFoot);
        }
      }
    }
  }

  return (
    <div className="space-y-2.5 text-[11.5px] leading-relaxed text-[#374151] dark:text-zinc-200">
      {introLines.map((line, i) => (
        <p key={`intro-${i}`}>{line}</p>
      ))}
      {numberedItems.length > 0 && (
        <ol className="space-y-1.5">
          {numberedItems.map((item) => (
            <li
              key={`item-${item.num}`}
              className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/80 dark:bg-zinc-900/70 border border-[#e7e9eb] dark:border-zinc-800"
            >
              <span className="w-5 h-5 rounded-md bg-[#e03153]/12 text-[#e03153] font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                {item.num}
              </span>
              <span>{item.body}</span>
            </li>
          ))}
        </ol>
      )}
      {footnotes.length > 0 && (
        <div className="pt-2 border-t border-[#e7e9eb] dark:border-zinc-800 space-y-1 text-[10px] italic text-[#6b7280] dark:text-zinc-400">
          {footnotes.map((f, i) => (
            <p key={`foot-${i}`}>{f}</p>
          ))}
        </div>
      )}
    </div>
  );
}
