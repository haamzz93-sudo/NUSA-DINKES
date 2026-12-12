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
import { useAuth } from "@/lib/auth";
import { AuthGuard } from "@/components/AuthGuard";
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

export default function StaffDashboardPage() {
  const { user } = useAuth();
  const isDokterParu = user?.role === "dokter_paru";
  const [regions, setRegions] = useState<RegionData[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [tbcStats, setTbcStats] = useState<{
    pending: number;
    sesuai: number;
    belum_sesuai: number;
    pendapat_kedua: number;
  } | null>(null);

  useEffect(() => {
    fetchApi<{ verification_stats?: { pending: number; sesuai: number; belum_sesuai: number; pendapat_kedua: number } }>("/tbc").then(
      (res) => {
        if (res?.verification_stats) setTbcStats(res.verification_stats);
      }
    );
  }, []);

  useEffect(() => {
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
  }, []);

  const filteredRegions = regions.filter((r) =>
    r.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <AuthGuard>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Clinical Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 p-6 rounded-2xl liquid-glass border-l-4 border-l-sky-600 shadow-sm">
          <div className="flex items-center gap-4">
            <img
              src="/nusa-char-nakes.jpg"
              alt="Asisten Medis NUSA Sehati"
              className="hidden sm:block w-24 h-20 rounded-2xl object-cover border border-sky-200 dark:border-sky-800 shadow-sm shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200">
                  {isDokterParu ? "Panel Dokter Spesialis Paru (RSUD)" : "Panel Kerja Petugas Kesehatan"}
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                  Puskesmas Jiwan • IHS: 1000122846
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {isDokterParu
                  ? "Verifikasi Radiologi TBC Mobil Rontgen & Pemetaan GIS"
                  : "Alur Terpadu CKG, Skrining TBC & Pemetaan Geospasial"}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
                {isDokterParu
                  ? "Tinjau antrean pasien hasil scan Mobil Rontgen desa, periksa Preview & Zoom foto toraks beserta Heatmap AI, lalu verifikasi Sesuai / Belum Sesuai ke Peta GIS."
                  : "Kelola pendaftaran e-KTP OCR, pemeriksaan skrining, analisis foto toraks TBC, dan pemetaan kasus di 15 Kecamatan Kabupaten Madiun."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isDokterParu && (
              <Link
                href="/ocr"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs transition-colors shadow-md "
              >
                <Scan className="w-4 h-4 text-sky-200" />
                <span>Mulai Alur CKG (KTP)</span>
              </Link>
            )}
            <Link
              href="/tbc"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition-colors shadow-sm"
            >
              <Stethoscope className="w-4 h-4" />
              <span>{isDokterParu ? "Buka Antrean TBC & Zoom X-Ray" : "TBC Scan Toraks"}</span>
            </Link>
            {isDokterParu && (
              <Link
                href="/gis"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-bold text-xs transition-colors shadow-sm"
              >
                <MapPin className="w-4 h-4" />
                <span>Peta GIS Kab. Madiun</span>
              </Link>
            )}
          </div>
        </div>

        {/* Ringkasan Antrean Dokter Paru */}
        {tbcStats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Link href="/tbc" className="p-4 rounded-2xl liquid-glass border-l-4 border-l-amber-500 shadow-sm hover:border-sky-500 transition">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Menunggu Verifikasi Dokter</p>
              <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">{tbcStats.pending}</p>
            </Link>
            <Link href="/tbc" className="p-4 rounded-2xl liquid-glass border-l-4 border-l-emerald-600 shadow-sm hover:border-sky-500 transition">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Terverifikasi Sesuai (DOTS/GIS)</p>
              <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{tbcStats.sesuai}</p>
            </Link>
            <Link href="/tbc" className="p-4 rounded-2xl liquid-glass border-l-4 border-l-rose-600 shadow-sm hover:border-sky-500 transition">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Belum Sesuai (Koreksi Dokter)</p>
              <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">{tbcStats.belum_sesuai}</p>
            </Link>
            <Link href="/tbc" className="p-4 rounded-2xl liquid-glass border-l-4 border-l-sky-600 shadow-sm hover:border-sky-500 transition">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Minta Pendapat Kedua</p>
              <p className="text-2xl font-extrabold text-sky-600 dark:text-sky-400 mt-1">{tbcStats.pendapat_kedua}</p>
            </Link>
          </div>
        )}

        {/* 4-Step Alur CKG */}
        {!isDokterParu && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CKG_FLOW_STEPS.map((item) => (
            <Link
              key={item.step}
              href={item.href}
              className="group p-4 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 hover:border-green-600 transition-all shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="w-7 h-7 rounded-lg bg-sky-600 text-sky-200 font-bold text-xs flex items-center justify-center">
                    {item.step}
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-green-600/40 group-hover:text-green-600" />
                </div>
                <h2 className="font-bold text-sm text-slate-900 dark:text-white">{item.title}</h2>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{item.desc}</p>
              </div>
              <span className="mt-3 text-[11px] font-bold text-sky-600 dark:text-sky-200 flex items-center gap-1 group-hover:underline">
                {item.cta} <ArrowRight className="w-3 h-3" />
              </span>
            </Link>
          ))}
        </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Peserta Skrining CKG</span>
              <Users className="w-4 h-4 text-sky-600 dark:text-green-400" />
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono">449.035</p>
            <p className="text-[11px] text-sky-600 dark:text-green-400 flex items-center gap-1 mt-1 font-semibold">
              <TrendingUp className="w-3 h-3" /> Kumulatif Kab. Madiun
            </p>
          </div>

          <div className="p-5 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Perlu Tatalaksana</span>
              <AlertCircle className="w-4 h-4 text-yellow-600 dark:text-sky-500" />
            </div>
            <p className="text-2xl font-bold text-yellow-700 dark:text-sky-500 font-mono">308.252</p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">Prioritas Rujukan &amp; Follow-up</p>
          </div>

          <div className="p-5 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Cakupan Wilayah GIS</span>
              <MapPin className="w-4 h-4 text-sky-600 dark:text-green-400" />
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono">15 Kec.</p>
            <p className="text-[11px] text-sky-600 dark:text-green-400 mt-1 font-semibold">
              Poligon Kab. Madiun + 14 Desa Jiwan
            </p>
          </div>

          <div className="p-5 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">SATUSEHAT HL7 FHIR</span>
              <Database className="w-4 h-4 text-sky-600 dark:text-green-400" />
            </div>
            <p className="text-2xl font-bold text-sky-600 dark:text-green-400 font-mono">2-Way Sync</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono">IHS: 1000122846</p>
          </div>
        </div>

        <JiwanMap />

        {/* Table */}
        <div className="p-6 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              Rekapitulasi 15 Kecamatan Kabupaten Madiun
            </h3>
            <input
              type="text"
              placeholder="Cari kecamatan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full sm:w-64 px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-green-200 font-semibold border-b border-slate-200 dark:border-slate-700">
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
                  <tr key={r.name} className="hover:bg-sky-50/40 dark:hover:bg-sky-950/20">
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">Kec. {r.name}</td>
                    <td className="py-3 px-4 font-mono">{(r.screened ?? 0).toLocaleString("id-ID")} jiwa</td>
                    <td className="py-3 px-4 font-mono font-bold text-sky-600 dark:text-green-400">{r.dm_cases ?? 0}</td>
                    <td className="py-3 px-4 font-mono font-bold text-yellow-700 dark:text-sky-500">{r.ht_cases ?? 0}</td>
                    <td className="py-3 px-4 font-mono font-bold text-rose-600 dark:text-rose-400">{r.tbc_cases ?? 0}</td>
                    <td className="py-3 px-4 text-right">
                      <Link href="/ocr" className="font-bold text-sky-600 dark:text-sky-200 hover:underline">
                        Input CKG →
                      </Link>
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
