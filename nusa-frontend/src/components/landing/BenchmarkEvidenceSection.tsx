"use client";

import { useState } from "react";
import { BarChart3, CheckCircle2, Cpu, ShieldCheck, ZoomIn, X } from "lucide-react";

const BENCHMARK_ROWS = [
  {
    model: "CNN DenseNet121 (torchxrayvision)",
    accuracy: "73.7%",
    sensitivity: "88.9%",
    specificity: "60.0%",
    f1: "76.2%",
    matrix: "TP=8, TN=6, FP=4, FN=1",
    note: "Grad-CAM piksel 100% deterministik, tidak bisa menolak non-X-Ray & tidak menulis 7 parameter",
    highlight: false,
  },
  {
    model: "MLLM Gemini Vision (gemini-3.5-flash-lite)",
    accuracy: "89.5%",
    sensitivity: "88.9%",
    specificity: "90.0%",
    f1: "88.9%",
    matrix: "TP=8, TN=9, FP=1, FN=1",
    note: "Akurat menyaring Normal (Spesifisitas 90%), menolak non-X-Ray (0%), dan membaca 7 parameter paru",
    highlight: false,
  },
  {
    model: "Hybrid CNN DenseNet121 + MLLM (Aktif)",
    accuracy: "89.5%",
    sensitivity: "88.9%",
    specificity: "90.0%",
    f1: "88.9%",
    matrix: "TP=8, TN=9, FP=1, FN=1",
    note: "Menggabungkan Grad-CAM piksel 100% konsisten (CNN) + validasi X-Ray & 7 parameter (MLLM)",
    highlight: true,
  },
];

const EVIDENCE_GALLERY = [
  {
    src: "/evidence/gradcam_cnn_run1.png",
    title: "Uji #1 — Grad-CAM Piksel CNN",
    caption: "Overlay Grad-CAM DenseNet121: Lung Opacity 61.5% (deterministik).",
  },
  {
    src: "/evidence/gradcam_cnn_run2.png",
    title: "Uji #2 (Foto Sama) — 100% Identik",
    caption: "Uji ulang menghasilkan overlay & skor CNN identik 61.5%.",
  },
  {
    src: "/evidence/cnn_scores_run1.png",
    title: "Skor CNN + 7 Parameter + MedGemma 2",
    caption: "Infiltration 55.3%, Effusion 52%, Consolidation 51.5% + analisis klinis.",
  },
  {
    src: "/evidence/non_xray_rejected.png",
    title: "Validasi Non-X-Ray (Ditolak 0%)",
    caption: "Gambar bukan rontgen otomatis ditolak sebagai Bukan Foto Rontgen Toraks.",
  },
];

export function BenchmarkEvidenceSection() {
  const [zoomImg, setZoomImg] = useState<{ src: string; title: string } | null>(null);

  return (
    <section id="benchmark" className="scroll-mt-24 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
            <BarChart3 className="w-3.5 h-3.5" />
            Bukti Riset &amp; Pengujian Langsung
          </span>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
            Benchmark Performa &amp; Uji Konsistensi Hybrid AI (CNN + MLLM)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-3xl">
            Pengujian langsung pada dataset klinis publik <strong>ieee8023 CXR</strong> (<em>n = 19</em> foto PA/AP: 9 Tuberculosis + 10 Normal, rata-rata respon <strong>6,42 detik/foto</strong>) serta uji konsistensi <strong>20x scan</strong> dan verifikasi Grad-CAM piksel <strong>DenseNet121</strong>.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-semibold px-3 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200 shrink-0">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Uji Konsistensi 20x: 100% Konsisten</span>
        </div>
      </div>

      {/* Chart + Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Grafik Perbandingan CNN vs MLLM vs Hybrid
            </span>
            <button
              type="button"
              onClick={() =>
                setZoomImg({
                  src: "/evidence/benchmark_chart.png",
                  title: "Grafik Benchmark CNN vs MLLM vs Hybrid",
                })
              }
              className="text-[10px] font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1 hover:underline"
            >
              <ZoomIn className="w-3 h-3" /> Perbesar
            </button>
          </div>
          <img
            src="/evidence/benchmark_chart.png"
            alt="Grafik Benchmark Performa Skrining TBC"
            onClick={() =>
              setZoomImg({
                src: "/evidence/benchmark_chart.png",
                title: "Grafik Benchmark CNN vs MLLM vs Hybrid",
              })
            }
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 cursor-zoom-in bg-white"
          />
        </div>

        <div className="lg:col-span-7 p-4 sm:p-5 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 space-y-3 overflow-x-auto">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
            <Cpu className="w-4 h-4 text-sky-600" />
            <span>Tabel Evaluasi Metrik Klinis (Confusion Matrix &amp; F1-Score)</span>
          </div>
          <table className="w-full text-left border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                <th className="py-2 pr-3 font-bold">Model / Arsitektur</th>
                <th className="py-2 px-2 font-bold">Akurasi</th>
                <th className="py-2 px-2 font-bold">Sensitivitas</th>
                <th className="py-2 px-2 font-bold">Spesifisitas</th>
                <th className="py-2 px-2 font-bold">F1-Score</th>
                <th className="py-2 pl-2 font-bold">Matrix</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
              {BENCHMARK_ROWS.map((r) => (
                <tr
                  key={r.model}
                  className={
                    r.highlight
                      ? "bg-emerald-50/70 dark:bg-emerald-950/30 font-semibold"
                      : ""
                  }
                >
                  <td className="py-2.5 pr-3">
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      {r.highlight && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                      <span>{r.model}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-normal mt-0.5">
                      {r.note}
                    </p>
                  </td>
                  <td className="py-2.5 px-2 font-mono">{r.accuracy}</td>
                  <td className="py-2.5 px-2 font-mono">{r.sensitivity}</td>
                  <td className="py-2.5 px-2 font-mono">{r.specificity}</td>
                  <td className="py-2.5 px-2 font-mono">{r.f1}</td>
                  <td className="py-2.5 pl-2 font-mono text-[10px] whitespace-nowrap">{r.matrix}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Browser Screenshot Evidence */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
          Bukti Screenshot Uji Langsung Sistem (Klik Gambar untuk Zoom)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {EVIDENCE_GALLERY.map((item) => (
            <button
              key={item.src}
              type="button"
              onClick={() => setZoomImg({ src: item.src, title: item.title })}
              className="text-left p-3 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 hover:border-sky-400 transition-all group space-y-2"
            >
              <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-950 border border-slate-200/60 dark:border-slate-700">
                <img
                  src={item.src}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute top-2 right-2 p-1 rounded-lg bg-slate-900/80 text-white opacity-80 group-hover:opacity-100">
                  <ZoomIn className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                <p className="text-[10px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                  {item.caption}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {zoomImg && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex flex-col p-4 sm:p-8"
          onClick={() => setZoomImg(null)}
        >
          <div
            className="flex items-center justify-between text-white pb-3 border-b border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm font-bold">{zoomImg.title}</p>
            <button
              type="button"
              onClick={() => setZoomImg(null)}
              className="p-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div
            className="flex-1 flex items-center justify-center overflow-auto pt-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={zoomImg.src}
              alt={zoomImg.title}
              className="max-h-[82vh] max-w-full object-contain rounded-xl shadow-2xl"
            />
          </div>
        </div>
      )}
    </section>
  );
}
