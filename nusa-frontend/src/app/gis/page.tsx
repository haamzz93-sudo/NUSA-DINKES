"use client";

import JiwanMap from "@/components/gis/JiwanMap";
import { AuthGuard } from "@/components/AuthGuard";
import { Info, ShieldAlert, BarChart3, Database } from "lucide-react";

export default function GisPage() {
  return (
    <AuthGuard>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200">
                Sistem Informasi Geografis (GIS)
              </span>
              <span className="text-xs text-slate-500">Kabupaten Madiun • 15 Kecamatan</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Peta Sebaran Epidemiologi &amp; Faktor Risiko Penyakit
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Visualisasi spasial tingkat Kecamatan (Kab. Madiun) &amp; Desa (Puskesmas Jiwan) untuk CKG Diabetes, Hipertensi, dan TBC Paru.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono bg-sky-50 dark:bg-sky-950/50 px-3 py-2 rounded-xl text-sky-800 dark:text-green-300 border border-slate-200 dark:border-slate-700">
            <Database className="w-3.5 h-3.5" />
            <span>Faskes Induk: Puskesmas Jiwan</span>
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
              <Info className="w-4 h-4 text-sky-600" />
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
