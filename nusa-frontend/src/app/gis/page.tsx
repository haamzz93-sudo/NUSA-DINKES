"use client";

import JiwanMap from "@/components/gis/JiwanMap";
import { MapPin, Info, ShieldAlert, BarChart3, Database } from "lucide-react";

export default function GisPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
              Sistem Informasi Geografis (GIS)
            </span>
            <span className="text-xs text-slate-500">Kecamatan Jiwan, Kab. Madiun</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Peta Sebaran Epidemiologi &amp; Faktor Risiko Penyakit
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            Visualisasi spasial tingkat desa/kelurahan untuk pemantauan program prioritas CKG &amp; Tatalaksana PTM (Diabetes Melitus &amp; Hipertensi).
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
          <Database className="w-3.5 h-3.5 text-teal-500" />
          <span>Faskes Induk: Puskesmas Jiwan</span>
        </div>
      </div>

      {/* Main Map */}
      <JiwanMap />

      {/* GIS Analytical Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <ShieldAlert className="w-4 h-4 text-rose-500" />
            <span>Klaster Kasus Tertinggi (Zona Merah)</span>
          </div>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong>Desa Sambirejo</strong> mencatat angka kasus baru Diabetes Melitus tertinggi (10 kasus baru + 8 riwayat), disusul <strong>Desa Jiwan</strong> (13 riwayat DM) dan <strong>Desa Bukur</strong>. Wilayah ini menjadi prioritas kunjungan nakes &amp; kader.
          </p>
        </div>

        <div className="p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <BarChart3 className="w-4 h-4 text-sky-500" />
            <span>Kesesuaian Target Skrining</span>
          </div>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
            Cakupan skrining tertinggi berada di <strong>Desa Jiwan</strong> (1.854 jiwa), <strong>Kincang Wetan</strong> (1.452 jiwa), dan <strong>Bukur</strong> (1.010 jiwa). Desa perbatasan seperti Wayut dan Bibrik memerlukan jadwal mobile CKG tambahan.
          </p>
        </div>

        <div className="p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Info className="w-4 h-4 text-teal-500" />
            <span>Integrasi Geocoding NUSA AI</span>
          </div>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
            Setiap kali pasien baru didaftarkan melalui modul KTP OCR, data alamat (Desa, RT/RW) secara otomatis di-plot ke dalam peta ini, memastikan peta selalu terbarukan tanpa proses ekspor-impor berulang.
          </p>
        </div>
      </div>
    </div>
  );
}
