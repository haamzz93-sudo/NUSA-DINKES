"use client";

import { useRouter } from "next/navigation";
import JiwanMap from "@/components/gis/JiwanMap";
import { AuthGuard } from "@/components/AuthGuard";
import { Info, ShieldAlert, BarChart3, Database, ArrowLeft } from "lucide-react";

export default function GisPage() {
  const router = useRouter();
  return (
    <AuthGuard>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153] mb-1">
              Sistem Informasi Geografis • Kab. Madiun (15 Kecamatan)
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Peta Sebaran Epidemiologi &amp; Faktor Risiko Penyakit
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Visualisasi spasial tingkat Kecamatan (Kab. Madiun) &amp; Desa (Puskesmas Jiwan) untuk CKG Diabetes, Hipertensi, dan TBC Paru.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined" && window.history.length > 1) {
                  router.back();
                } else {
                  router.push("/dashboard");
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#171717] hover:bg-[#2a2c30] text-white text-xs font-bold transition-all active:scale-95 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#e03153]" />
              <span>Kembali ke Halaman Sebelumnya</span>
            </button>
            <div className="flex items-center gap-2 text-xs font-mono bg-[#e7e9eb]/60 dark:bg-zinc-900 px-3 py-2 rounded-full text-[#171717] dark:text-zinc-200 border border-[#b8bcb3]/70 dark:border-zinc-700">
              <Database className="w-3.5 h-3.5 text-[#e03153]" />
              <span>Faskes Induk: Puskesmas Jiwan</span>
            </div>
          </div>
        </div>

        {/* Main Map */}
        <JiwanMap />

        {/* GIS Analytical Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <ShieldAlert className="w-4 h-4 text-rose-500" />
              <span>Klaster Kasus Tertinggi</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong>Kec. Jiwan</strong> (Desa Sambirejo, Jiwan, Bukur) menjadi prioritas pemantauan kasus Diabetes Melitus, Hipertensi, dan pelacakan kontak TBC.
            </p>
          </div>

          <div className="p-4 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <BarChart3 className="w-4 h-4 text-yellow-600" />
              <span>Kesesuaian Target Skrining</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              Cakupan tertinggi berada di Desa Jiwan, Kincang Wetan, dan Bukur. Wilayah perbatasan perlu jadwal mobile CKG &amp; TBC aktif.
            </p>
          </div>

          <div className="p-4 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <Info className="w-4 h-4 text-[#e03153]" />
              <span>Integrasi Geocoding Otomatis</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              Setiap input dari KTP OCR dan Scan Toraks TBC otomatis memperbarui statistik peta GIS tanpa proses ekspor-impor ulang.
            </p>
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
