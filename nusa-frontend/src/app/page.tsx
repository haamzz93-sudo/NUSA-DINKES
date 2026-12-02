"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Users,
  MapPin,
  Scan,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  Database,
  Stethoscope,
  CheckCircle2,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import JiwanMap from "@/components/gis/JiwanMap";

interface RegionData {
  name: string;
  screened?: number;
  dm_cases?: number;
  ht_cases?: number;
  tbc_cases?: number;
}

const CKG_FLOW_STEPS = [
  {
    step: "1",
    title: "Pendaftaran (e-KTP OCR)",
    desc: "Scan KTP otomatis & cocokan NIK ke antrean ASIK tanpa input ganda.",
    href: "/ocr",
    cta: "Buka Pendaftaran",
  },
  {
    step: "2",
    title: "Pemeriksaan & Skrining",
    desc: "Input Tensi, Gula Darah (GDS), serta Skrining TBC Scan Toraks.",
    href: "/tbc",
    cta: "Scan Toraks TBC",
  },
  {
    step: "3",
    title: "Tatalaksana & SATUSEHAT",
    desc: "Catat diagnosis ICD-10 & kirim otomatis ke server SATUSEHAT.",
    href: "/tatalaksana",
    cta: "Lihat Antrean",
  },
  {
    step: "4",
    title: "Pemetaan Hasil (GIS)",
    desc: "Visualisasi sebaran kasus per Kecamatan Kab. Madiun & Desa Jiwan.",
    href: "/gis",
    cta: "Buka Peta GIS",
  },
];

export default function DashboardPage() {
  const [regions, setRegions] = useState<RegionData[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const loadDashboard = () => {
      fetch("/data/madiun_kecamatan_geojson.json")
        .then((res) => res.json())
        .then((data) => {
          if (data?.features) {
            const list: RegionData[] = data.features.map((f: { properties: RegionData }) => f.properties);
            list.sort((a, b) => (b.screened ?? 0) - (a.screened ?? 0));
            setRegions(list);
          }
        })
        .catch(() => {
          fetchApi<{ features: Array<{ properties: RegionData }> }>("/gis/jiwan-choropleth").then((res) => {
            if (res?.features) setRegions(res.features.map((f) => f.properties));
          });
        });
    };

    loadDashboard();
  }, []);

  const filteredRegions = regions.filter((r) =>
    r.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Executive Banner (Hijau - Putih - Kuning) */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 p-6 rounded-2xl liquid-glass border-l-4 border-l-green-700 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-yellow-400 text-green-950">
              <span className="w-1.5 h-1.5 rounded-full bg-green-700 animate-pulse" />
              Dinas Kesehatan Kab. Madiun • NUSA / Sehati
            </span>
            <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
              Periode: Jan - Des 2026
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Alur Terpadu CKG, Skrining TBC &amp; Pemetaan Geospasial
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
            Platform terintegrasi mulai dari pendaftaran e-KTP OCR, pemeriksaan CKG &amp; Scan Toraks TBC, hingga pemetaan hasil di 15 Kecamatan Kabupaten Madiun.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/ocr"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-700 hover:bg-green-800 text-white font-semibold text-xs transition-colors shadow-md border-b-2 border-yellow-400"
          >
            <Scan className="w-4 h-4 text-yellow-300" />
            <span>Mulai Alur CKG (KTP)</span>
          </Link>
          <Link
            href="/tbc"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-500 text-green-950 font-bold text-xs transition-colors shadow-sm"
          >
            <Stethoscope className="w-4 h-4" />
            <span>TBC Scan Toraks</span>
          </Link>
        </div>
      </div>

      {/* 4-Step Alur CKG Pendaftaran -> Pemetaan Hasil */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {CKG_FLOW_STEPS.map((item) => (
          <Link
            key={item.step}
            href={item.href}
            className="group p-4 rounded-2xl liquid-glass border border-green-200 dark:border-green-900 hover:border-green-600 dark:hover:border-yellow-400 transition-all shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="w-7 h-7 rounded-lg bg-green-700 text-yellow-300 font-bold text-xs flex items-center justify-center">
                  {item.step}
                </span>
                <CheckCircle2 className="w-4 h-4 text-green-600/40 group-hover:text-green-600 transition-colors" />
              </div>
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">{item.title}</h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{item.desc}</p>
            </div>
            <span className="mt-3 text-[11px] font-bold text-green-700 dark:text-yellow-300 flex items-center gap-1 group-hover:underline">
              {item.cta} <ArrowRight className="w-3 h-3" />
            </span>
          </Link>
        ))}
      </div>

      {/* 4 Core KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl liquid-glass border border-green-200 dark:border-green-900 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Peserta Skrining CKG</span>
            <div className="p-2 rounded-lg bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono">449.035</p>
          <p className="text-[11px] text-green-700 dark:text-green-400 flex items-center gap-1 mt-1 font-semibold">
            <TrendingUp className="w-3 h-3" />
            Kumulatif Kab. Madiun
          </p>
        </div>

        <div className="p-5 rounded-2xl liquid-glass border border-green-200 dark:border-green-900 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Perlu Tatalaksana</span>
            <div className="p-2 rounded-lg bg-yellow-100 dark:bg-yellow-950/60 text-yellow-700 dark:text-yellow-400">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-yellow-700 dark:text-yellow-400 font-mono">308.252</p>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            Prioritas Tindak Lanjut &amp; Rujukan
          </p>
        </div>

        <div className="p-5 rounded-2xl liquid-glass border border-green-200 dark:border-green-900 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Cakupan Wilayah GIS</span>
            <div className="p-2 rounded-lg bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-400">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono">15 Kec.</p>
          <p className="text-[11px] text-green-700 dark:text-green-400 mt-1 font-semibold">
            Poligon Resmi Kab. Madiun + 14 Desa Jiwan
          </p>
        </div>

        <div className="p-5 rounded-2xl liquid-glass border border-green-200 dark:border-green-900 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">SATUSEHAT HL7 FHIR</span>
            <div className="p-2 rounded-lg bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-400">
              <Database className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-green-700 dark:text-green-400 font-mono">2-Way Sync</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
            IHS: 1000122846
          </p>
        </div>
      </div>

      {/* GIS Map Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <MapPin className="w-5 h-5 text-green-700 dark:text-yellow-400" />
              Peta Sebaran Kesehatan Kab. Madiun (15 Kecamatan &amp; 14 Desa Jiwan)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Menggunakan poligon batas administratif resmi dari <code>kecamatan.zip</code> untuk pemetaan Diabetes, Hipertensi, dan TBC Paru.
            </p>
          </div>
          <Link
            href="/gis"
            className="text-xs font-bold text-green-700 dark:text-yellow-300 hover:underline flex items-center gap-1"
          >
            Full Map <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <JiwanMap />
      </div>

      {/* Kecamatan Table */}
      <div className="p-6 rounded-2xl liquid-glass border border-green-200 dark:border-green-900 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              Rekapitulasi 15 Kecamatan Kabupaten Madiun
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Data skrining CKG &amp; indikasi TBC per kecamatan
            </p>
          </div>

          <div className="w-full sm:w-64">
            <input
              type="text"
              placeholder="Cari kecamatan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-xl border border-green-200 dark:border-green-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-green-600 text-slate-800 dark:text-slate-200"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-green-50 dark:bg-green-950/60 text-green-900 dark:text-green-200 font-semibold border-b border-green-200 dark:border-green-800">
              <tr>
                <th className="py-3 px-4">Kecamatan</th>
                <th className="py-3 px-4">Total Skrining CKG</th>
                <th className="py-3 px-4">Diabetes (DM)</th>
                <th className="py-3 px-4">Hipertensi (HT)</th>
                <th className="py-3 px-4">Indikasi TBC/PPOK</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-green-100 dark:divide-green-900/50">
              {filteredRegions.map((r) => (
                <tr key={r.name} className="hover:bg-green-50/40 dark:hover:bg-green-950/20">
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">Kec. {r.name}</td>
                  <td className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300">
                    {(r.screened ?? 0).toLocaleString("id-ID")} jiwa
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-green-700 dark:text-green-400">
                    {r.dm_cases ?? 0}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-yellow-700 dark:text-yellow-400">
                    {r.ht_cases ?? 0}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-rose-600 dark:text-rose-400">
                    {r.tbc_cases ?? 0}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link
                      href="/ocr"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-green-700 dark:text-yellow-300 hover:underline"
                    >
                      Input CKG <ArrowRight className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
