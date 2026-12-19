"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Cpu,
  ExternalLink,
  Scale,
  ShieldCheck,
  ZoomIn,
  X,
} from "lucide-react";
import { NumberTicker } from "@/components/ui/number-ticker";

const BENCHMARK_STANDARDS = [
  {
    metric: "Sensitivitas",
    whoTarget: "≥ 90,0%",
    nusaResult: "88,9%",
    status: "Mendekati target (selisih −1,1% pada n = 19)",
  },
  {
    metric: "Spesifisitas",
    whoTarget: "≥ 70,0%",
    nusaResult: "90,0%",
    status: "Melampaui target (+20,0%)",
  },
  {
    metric: "Akurasi & F1-Score",
    whoTarget: "Acuan pelengkap (TP, TN, FP, FN)",
    nusaResult: "89,5% / 88,9%",
    status: "TP=8, TN=9, FP=1, FN=1",
  },
];

const REFERENCES = [
  {
    id: 1,
    authors: "World Health Organization (WHO)",
    year: "2021",
    title: "WHO Consolidated Guidelines on Tuberculosis: Module 2 — Screening: Systematic screening for tuberculosis disease",
    venue: "Geneva: WHO (Tolok ukur skrining CAD/AI: sensitivitas ≥ 90% dan spesifisitas ≥ 70%)",
    url: "https://www.who.int/publications/i/item/9789240022676",
  },
  {
    id: 2,
    authors: "Cohen, J. P., Morrison, P., & Dao, L.",
    year: "2020",
    title: "COVID-19 Image Data Collection (dataset publik ieee8023 CXR)",
    venue: "arXiv:2003.11597 — repositori github.com/ieee8023/covid-chestxray-dataset",
    url: "https://arxiv.org/abs/2003.11597",
  },
  {
    id: 3,
    authors: "Cohen, J. P., Viviano, J. D., Bertin, P., Morrison, P., et al.",
    year: "2022",
    title: "TorchXRayVision: A library of chest X-ray datasets and models",
    venue: "PMLR Vol. 172 (MIDL 2022), hlm. 231–249",
    url: "https://proceedings.mlr.press/v172/cohen22a.html",
  },
  {
    id: 4,
    authors: "Selvaraju, R. R., Cogswell, M., Das, A., Vedantam, R., Parikh, D., & Batra, D.",
    year: "2017",
    title: "Grad-CAM: Visual Explanations from Deep Networks via Gradient-based Localization",
    venue: "IEEE International Conference on Computer Vision (ICCV 2017)",
    url: "https://arxiv.org/abs/1610.02391",
  },
  {
    id: 5,
    authors: "Sellergren, A., et al.",
    year: "2025",
    title: "MedGemma Technical Report",
    venue: "Google Health AI Developer Foundations, arXiv:2507.05201",
    url: "https://arxiv.org/abs/2507.05201",
  },
];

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
    src: "/evidence/ev_run1_gradcam.png",
    title: "Uji #1 — Foto Real + Grad-CAM CNN",
    caption: "1_xray_paru_infiltrat.jpg: Indikasi TB Paru Aktif (92%), CNN Lung Opacity 61.4% (26.69s).",
  },
  {
    src: "/evidence/ev_run2_identical.png",
    title: "Uji #2 (Foto Sama) — 100% Identik",
    caption: "Uji ulang menghasilkan Indikasi TB Paru Aktif (92%) & skor CNN identik 61.4% (4.4s).",
  },
  {
    src: "/evidence/ev_cnn_scores_7param.png",
    title: "Skor CNN + Temuan Klinis Paru",
    caption: "Infiltrat bilateral, konsolidasi lobus bawah, & ringkasan klinis real dari API.",
  },
  {
    src: "/evidence/ev_non_xray_rejected.png",
    title: "Validasi Non-X-Ray (Ditolak 0%)",
    caption: "4_bukan_xray_contoh.png ditolak otomatis sebagai Bukan Foto Rontgen Toraks (3.08s).",
  },
];

export function BenchmarkEvidenceSection() {
  const [zoomImg, setZoomImg] = useState<{ src: string; title: string } | null>(null);
  const [showReferences, setShowReferences] = useState(false);

  return (
    <section id="benchmark" className="scroll-mt-24 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
            Bukti Riset &amp; Pengujian Langsung
          </p>
          <h2 className="text-2xl font-bold text-[#171717] dark:text-white mt-1.5">
            Benchmark Performa &amp; Uji Konsistensi Hybrid AI (CNN + MLLM)
          </h2>
          <p className="text-xs sm:text-sm text-[#7a868c] dark:text-zinc-300 mt-1 max-w-3xl">
            Pengujian langsung pada dataset klinis publik <strong>ieee8023 CXR</strong> (<em>n = 19</em> foto PA/AP: 9 Tuberculosis + 10 Normal, rata-rata respon <strong>6,42 detik/foto</strong>) serta uji konsistensi <strong>20x scan</strong> dan verifikasi Grad-CAM piksel <strong>DenseNet121</strong>.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-semibold px-3 py-2 rounded-xl bg-[#e7e9eb]/80 dark:bg-zinc-900 border border-[#b8bcb3] dark:border-zinc-700 text-[#171717] dark:text-zinc-200 shrink-0">
          <ShieldCheck className="w-4 h-4 text-[#e03153]" />
          <span>
            Uji 5× Landing + 5× Nakes: <NumberTicker value={100} suffix="%" className="font-bold text-[#e03153]" /> Konsisten (9/9 selesai)
          </span>
        </div>
      </div>

      {/* Chart + Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Grafik Uji Konsistensi Terbaru (5× Landing + 5× Nakes)
            </span>
            <button
              type="button"
              onClick={() =>
                setZoomImg({
                  src: "/evidence/consistency_5x_latest.png",
                  title: "Grafik Uji Konsistensi 5x Landing + 5x Nakes + Non-X-Ray",
                })
              }
              className="text-[10px] font-bold text-[#171717] dark:text-[#e7e9eb] flex items-center gap-1 hover:underline"
            >
              <ZoomIn className="w-3 h-3" /> Perbesar
            </button>
          </div>
          <img
            src="/evidence/consistency_5x_latest.png"
            alt="Grafik Uji Konsistensi 5x Landing dan 5x Nakes"
            onClick={() =>
              setZoomImg({
                src: "/evidence/consistency_5x_latest.png",
                title: "Grafik Uji Konsistensi 5x Landing + 5x Nakes + Non-X-Ray",
              })
            }
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 cursor-zoom-in bg-white"
          />
          <p className="text-[10px] text-[#7a868c] dark:text-zinc-400 leading-snug">
            Uji nyata API live (<code>preview_only</code>): <strong>9/9 selesai</strong> konsisten <em>Indikasi TB Paru Aktif</em> (91%–92%, rata-rata 15,48 dtk), <strong>8/8 skor CNN DenseNet121 = 18.2%</strong> identik, <strong>Non-X-Ray ditolak 0%</strong> (13,74 dtk). Catatan: L1 cold-start CNN (tanpa Grad-CAM) &amp; N5 timeout &gt;60 dtk.
          </p>
        </div>

        <div className="lg:col-span-7 p-4 sm:p-5 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 space-y-3 overflow-x-auto">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
            <Cpu className="w-4 h-4 text-[#e03153]" />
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
                      ? "bg-[#e03153]/[0.07] dark:bg-[#e03153]/15 font-semibold"
                      : ""
                  }
                >
                  <td className="py-2.5 pr-3">
                    <div className="font-bold text-[#171717] dark:text-white flex items-center gap-1.5">
                      {r.highlight && <CheckCircle2 className="w-3.5 h-3.5 text-[#e03153] shrink-0" />}
                      <span>{r.model}</span>
                    </div>
                    <p className="text-[10px] text-[#7a868c] dark:text-zinc-400 font-normal mt-0.5">
                      {r.note}
                    </p>
                  </td>
                  <td className="py-2.5 px-2 font-mono">
                    <NumberTicker value={parseFloat(r.accuracy)} decimals={1} suffix="%" />
                  </td>
                  <td className="py-2.5 px-2 font-mono">
                    <NumberTicker value={parseFloat(r.sensitivity)} decimals={1} suffix="%" />
                  </td>
                  <td className="py-2.5 px-2 font-mono">
                    <NumberTicker value={parseFloat(r.specificity)} decimals={1} suffix="%" />
                  </td>
                  <td className="py-2.5 px-2 font-mono">
                    <NumberTicker value={parseFloat(r.f1)} decimals={1} suffix="%" />
                  </td>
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
              className="text-left p-3 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 hover:border-[#e03153] transition-all group space-y-2"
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

      {/* Collapsible Scientific Disclaimer, WHO Benchmark Standards & Verified Bibliography */}
      <div className="rounded-2xl liquid-glass border border-[#e03153]/25 bg-white/75 dark:bg-zinc-900/60 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowReferences((v) => !v)}
          aria-expanded={showReferences}
          className="w-full text-left p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/60 dark:hover:bg-zinc-800/40 transition-colors"
        >
          <div className="flex items-start gap-3 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[#e03153] shrink-0 mt-0.5" />
            <div className="space-y-1 min-w-0">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#171717] dark:text-white">
                Disclaimer Metodologi, Tolok Ukur WHO &amp; Daftar Pustaka
              </h4>
              <p className="text-[11px] text-[#4b555a] dark:text-zinc-300 leading-relaxed">
                <strong>Inti:</strong> Uji pendahuluan (<em>pilot</em>) <code className="font-mono text-[10px]">n = 19</code> citra{" "}
                <code className="font-mono text-[10px]">ieee8023 CXR</code> — Sensitivitas <strong>88,9%</strong> (acuan WHO ≥ 90%),
                Spesifisitas <strong>90,0%</strong> (acuan WHO ≥ 70%), <strong>5 referensi ilmiah terverifikasi</strong>. Alat bantu
                skrining awal, wajib konfirmasi TCM GeneXpert &amp; Dokter Sp.P.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#e03153]/10 text-[#e03153] text-[11px] font-bold shrink-0 self-start sm:self-center">
            <span>{showReferences ? "Sembunyikan" : "Selengkapnya"}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                showReferences ? "rotate-180" : ""
              }`}
            />
          </span>
        </button>

        <div
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            showReferences ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden min-h-0">
            <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-3 border-t border-[#e7e9eb] dark:border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 p-4 rounded-2xl bg-[#f4f5f6]/80 dark:bg-zinc-950/50 border border-[#e7e9eb] dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#e03153] shrink-0" />
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#171717] dark:text-white">
                  Disclaimer Metodologi &amp; Batasan Uji
                </h4>
              </div>
              <p className="text-[11px] text-[#4b555a] dark:text-zinc-300 leading-relaxed">
                Seluruh angka benchmark pada halaman ini merupakan <strong>uji pendahuluan (pilot benchmark)</strong> pada{" "}
                <code className="font-mono text-[10px]">n = 19</code> citra publik <code className="font-mono text-[10px]">ieee8023 CXR</code>{" "}
                (9 Tuberculosis + 10 Normal), <strong>bukan uji klinis skala besar</strong>. Hasil AI bersifat{" "}
                <strong>alat bantu skrining awal</strong>, bukan diagnosis medis final; kepastian diagnosis TBC dan terapi OAT wajib melalui
                pemeriksaan dahak <strong>TCM (GeneXpert)</strong> serta verifikasi <strong>Dokter Spesialis Paru (Sp.P)</strong>.
              </p>
              <p className="text-[11px] text-[#7a868c] dark:text-zinc-400 leading-relaxed">
                Catatan transparansi uji konsistensi (5× Landing + 5× Nakes): 9/9 scan selesai menghasilkan prediksi konsisten{" "}
                <em>Indikasi TB Paru Aktif</em> (91%–92%); 8/8 pemanggilan CNN hangat menghasilkan skor identik{" "}
                <code className="font-mono text-[10px]">18.2%</code>; tercatat 1 kejadian <em>cold-start</em> CNN dan 1{" "}
                <em>timeout</em> &gt;60 detik.
              </p>

              <div className="pt-2 border-t border-[#e7e9eb] dark:border-slate-800 space-y-2">
                <div className="flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-[#e03153]" />
                  <p className="text-[11px] font-bold text-[#171717] dark:text-white">
                    Tolok Ukur Acuan Riset (WHO CAD 2021)
                  </p>
                </div>
                <div className="space-y-1.5">
                  {BENCHMARK_STANDARDS.map((s) => (
                    <div
                      key={s.metric}
                      className="p-2.5 rounded-xl bg-white/80 dark:bg-zinc-900/70 border border-[#e7e9eb] dark:border-slate-800 text-[10px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#171717] dark:text-white">{s.metric}</span>
                        <span className="font-mono font-bold text-[#e03153]">
                          NUSA: {s.nusaResult}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5 text-[#7a868c] dark:text-zinc-400">
                        <span>Acuan: {s.whoTarget}</span>
                        <span className="text-right">{s.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 p-4 rounded-2xl bg-[#f4f5f6]/80 dark:bg-zinc-950/50 border border-[#e7e9eb] dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#e03153] shrink-0" />
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#171717] dark:text-white">
                  Daftar Pustaka &amp; Sumber Referensi Terverifikasi
                </h4>
              </div>
              <p className="text-[11px] text-[#7a868c] dark:text-zinc-400 leading-relaxed">
                Acuan metrik, dataset publik, arsitektur model, dan metode visualisasi Heatmap yang digunakan pada NUSA Sehati dapat ditelusuri
                langsung melalui publikasi ilmiah berikut:
              </p>
              <ol className="space-y-2.5">
                {REFERENCES.map((ref) => (
                  <li
                    key={ref.id}
                    className="p-3 rounded-xl bg-white/80 dark:bg-zinc-900/70 border border-[#e7e9eb] dark:border-slate-800 text-[11px] leading-snug"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="font-mono font-bold text-[#e03153] shrink-0">[{ref.id}]</span>
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <p className="text-[#171717] dark:text-white">
                          <span className="font-semibold">{ref.authors}</span> ({ref.year}).{" "}
                          <em>{ref.title}</em>.
                        </p>
                        <p className="text-[10px] text-[#7a868c] dark:text-zinc-400">{ref.venue}</p>
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#e03153] hover:underline break-all pt-0.5"
                        >
                          <span>{ref.url}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        </a>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          </div>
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
