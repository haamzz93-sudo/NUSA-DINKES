"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Users,
  MapPin,
  Scan,
  ArrowRight,
  Database,
  Stethoscope,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  ShieldCheck,
  Bot,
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

interface RecentTbcItem {
  id: number;
  patient_name: string;
  kecamatan?: string;
  toraks_result?: string;
  doctor_feedback?: string | null;
  created_at?: string;
}

export default function StaffDashboardPage() {
  const { user } = useAuth();
  const isDokterParu = user?.role === "dokter_paru";
  const [regions, setRegions] = useState<RegionData[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [recentRecords, setRecentRecords] = useState<RecentTbcItem[]>([]);
  const [tbcStats, setTbcStats] = useState<{
    pending: number;
    sesuai: number;
    belum_sesuai: number;
    pendapat_kedua: number;
  } | null>(null);

  useEffect(() => {
    fetchApi<{
      data?: RecentTbcItem[];
      verification_stats?: {
        pending: number;
        sesuai: number;
        belum_sesuai: number;
        pendapat_kedua: number;
      };
    }>("/tbc").then((res) => {
      if (res?.verification_stats) setTbcStats(res.verification_stats);
      if (res?.data) setRecentRecords(res.data.slice(0, 4));
    });
  }, []);

  useEffect(() => {
    fetch("/data/madiun_kecamatan_geojson.json")
      .then((res) => res.json())
      .then((data) => {
        if (data?.features) {
          const list: RegionData[] = data.features.map(
            (f: { properties: RegionData }) => f.properties,
          );
          list.sort((a, b) => (b.screened ?? 0) - (a.screened ?? 0));
          setRegions(list);
        }
      })
      .catch(() => {
        fetchApi<{ features: Array<{ properties: RegionData }> }>(
          "/gis/jiwan-choropleth",
        ).then((res) => {
          if (res?.features) setRegions(res.features.map((f) => f.properties));
        });
      });
  }, []);

  const filteredRegions = regions.filter((r) =>
    r.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const firstName = user?.name ? user.name.split(",")[0] : "Petugas";

  return (
    <AuthGuard>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">
        {/* 1. TBcheck-Style Editorial Welcome Banner (Liquid Glass + Soft Aura) */}
        <div
          className="relative overflow-hidden rounded-3xl liquid-glass p-7 sm:p-10 border border-[#b8bcb3]/60 dark:border-white/15 shadow-sm"
          style={{
            background:
              "radial-gradient(circle at 88% 22%, rgba(224,49,83,0.12) 0%, rgba(231,233,235,0.45) 42%, rgba(255,255,255,0.88) 100%)",
          }}
        >
          <div className="relative z-10 max-w-2xl space-y-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
              {isDokterParu
                ? "Dashboard Dokter Spesialis Paru"
                : "Dashboard Petugas Kesehatan"}
            </p>

            <div className="space-y-2">
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#171717] dark:text-white">
                Selamat datang, {firstName}.
              </h1>
              <p className="text-sm text-[#4a5258] dark:text-zinc-300 leading-relaxed">
                {isDokterParu
                  ? "Tinjau antrean foto toraks pasien, periksa Heatmap Grad-CAM & 7 parameter paru, lalu verifikasi hasilnya ke Peta GIS Kab. Madiun."
                  : "Kelola pendaftaran e-KTP 2 detik, layanan Cek Kesehatan Gratis (CKG), dan skrining foto toraks TBC dalam satu alur kerja yang rapi."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!isDokterParu ? (
                <Link
                  href="/ocr"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#171717] hover:bg-[#2a2c30] text-white font-bold text-xs shadow-sm transition-all active:scale-95"
                >
                  <Scan className="w-3.5 h-3.5 text-[#e03153]" />
                  <span>Mulai Alur CKG (KTP)</span>
                </Link>
              ) : (
                <Link
                  href="/tbc"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#171717] hover:bg-[#2a2c30] text-white font-bold text-xs shadow-sm transition-all active:scale-95"
                >
                  <Stethoscope className="w-3.5 h-3.5 text-[#e03153]" />
                  <span>Verifikasi Antrean X-Ray</span>
                </Link>
              )}

              <Link
                href={isDokterParu ? "/gis" : "/tbc"}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full liquid-btn text-[#171717] font-bold text-xs"
              >
                {isDokterParu ? (
                  <>
                    <MapPin className="w-3.5 h-3.5 text-[#e03153]" />
                    <span>Lihat Peta GIS</span>
                  </>
                ) : (
                  <>
                    <Stethoscope className="w-3.5 h-3.5 text-[#e03153]" />
                    <span>Scan Toraks TBC</span>
                  </>
                )}
              </Link>
            </div>

            {/* 3 Concise Status Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e7e9eb]/90 dark:bg-zinc-800 text-[#171717] dark:text-zinc-200 border border-[#b8bcb3]/70 dark:border-zinc-700">
                <Clock className="w-3 h-3 text-[#e03153]" />
                {tbcStats?.pending ?? 0} foto toraks perlu dicek
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e7e9eb]/90 dark:bg-zinc-800 text-[#171717] dark:text-zinc-200 border border-[#b8bcb3]/70 dark:border-zinc-700">
                <CheckCircle2 className="w-3 h-3 text-[#7a868c]" />
                {tbcStats?.sesuai ?? 0} sudah ditinjau dokter
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e7e9eb]/90 dark:bg-zinc-800 text-[#171717] dark:text-zinc-200 border border-[#b8bcb3]/70 dark:border-zinc-700">
                <ShieldCheck className="w-3 h-3 text-[#e03153]" />
                Puskesmas Jiwan • Terhubung SATUSEHAT
              </span>
            </div>
          </div>
        </div>

        {/* 2. 3-Column Clean KPI Cards (TBcheck Minimalist Style) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white/90 dark:bg-zinc-900/90 border border-[#b8bcb3]/60 dark:border-zinc-800 shadow-xs space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#7a868c]">
              <Users className="w-3.5 h-3.5 text-[#e03153]" />
              Peserta Skrining CKG
            </span>
            <p className="text-2xl font-extrabold text-[#171717] dark:text-white tabular-nums">
              449.035
            </p>
            <p className="text-[11px] text-[#7a868c]">
              Kumulatif 15 Kec. Kab. Madiun
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/90 dark:bg-zinc-900/90 border border-[#b8bcb3]/60 dark:border-zinc-800 shadow-xs space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#7a868c]">
              <Stethoscope className="w-3.5 h-3.5 text-[#e03153]" />
              Antrean TBC / Verifikasi
            </span>
            <p className="text-2xl font-extrabold text-[#171717] dark:text-white tabular-nums">
              {tbcStats ? tbcStats.pending + tbcStats.sesuai : 0}
            </p>
            <p className="text-[11px] text-[#7a868c]">
              {tbcStats?.pending ?? 0} dalam antrean • {tbcStats?.sesuai ?? 0} selesai
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/90 dark:bg-zinc-900/90 border border-[#b8bcb3]/60 dark:border-zinc-800 shadow-xs space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#7a868c]">
              <Database className="w-3.5 h-3.5 text-[#e03153]" />
              SATUSEHAT HL7 FHIR
            </span>
            <p className="text-2xl font-extrabold text-[#171717] dark:text-white tabular-nums">
              2-Way Sync
            </p>
            <p className="text-[11px] text-[#7a868c]">
              IHS: 1000122846 • 14 Desa Jiwan
            </p>
          </div>
        </div>

        {/* 3. Aksi Cepat (Semua Fitur Utama di Dashboard ala TBcheck) */}
        <div className="space-y-3">
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#7a868c]">
            Aksi Cepat &amp; Layanan Utama
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {!isDokterParu ? (
              <>
                <Link
                  href="/ocr"
                  className="group p-6 rounded-2xl bg-white/95 dark:bg-zinc-900/95 border border-[#b8bcb3]/60 dark:border-zinc-800 hover:border-[#e03153] transition-all flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="w-9 h-9 rounded-xl bg-[#171717] text-white flex items-center justify-center">
                      <Scan className="w-4 h-4" />
                    </div>
                    <h2 className="text-base font-bold text-[#171717] dark:text-white">
                      Pendaftaran e-KTP &amp; Smart-Triage.
                    </h2>
                    <p className="text-xs text-[#7a868c] dark:text-zinc-400">
                      Scan KTP 2 detik, wawancara CKG, dan cek vital gratis tanpa input ganda.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#171717] dark:text-white group-hover:text-[#e03153]">
                    Buka <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>

                <Link
                  href="/tbc"
                  className="group p-6 rounded-2xl bg-white/95 dark:bg-zinc-900/95 border border-[#b8bcb3]/60 dark:border-zinc-800 hover:border-[#e03153] transition-all flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="w-9 h-9 rounded-xl bg-[#e7e9eb] text-[#171717] flex items-center justify-center">
                      <Stethoscope className="w-4 h-4 text-[#e03153]" />
                    </div>
                    <h2 className="text-base font-bold text-[#171717] dark:text-white">
                      TBC Scan Toraks (Hybrid AI).
                    </h2>
                    <p className="text-xs text-[#7a868c] dark:text-zinc-400">
                      Unggah X-Ray toraks, analisis DenseNet121 × MedGemma 2, lalu kirim ke Dokter Paru.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#171717] dark:text-white group-hover:text-[#e03153]">
                    Buka <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>

                <Link
                  href="/medgemma"
                  className="group p-6 rounded-2xl bg-white/95 dark:bg-zinc-900/95 border border-[#b8bcb3]/60 dark:border-zinc-800 hover:border-[#e03153] transition-all flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="w-9 h-9 rounded-xl bg-[#e7e9eb] text-[#171717] flex items-center justify-center">
                      <Bot className="w-4 h-4 text-[#e03153]" />
                    </div>
                    <h2 className="text-base font-bold text-[#171717] dark:text-white">
                      MedGemma &amp; Prompting TBC.
                    </h2>
                    <p className="text-xs text-[#7a868c] dark:text-zinc-400">
                      Atur prompt &amp; tolok ukur resmi kesehatan untuk output cek TBC serta konsultasi klinis.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#171717] dark:text-white group-hover:text-[#e03153]">
                    Buka <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>

                <Link
                  href="/gis"
                  className="group p-6 rounded-2xl bg-white/95 dark:bg-zinc-900/95 border border-[#b8bcb3]/60 dark:border-zinc-800 hover:border-[#e03153] transition-all flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="w-9 h-9 rounded-xl bg-[#e7e9eb] text-[#171717] flex items-center justify-center">
                      <MapPin className="w-4 h-4 text-[#e03153]" />
                    </div>
                    <h2 className="text-base font-bold text-[#171717] dark:text-white">
                      Peta GIS Kab. Madiun.
                    </h2>
                    <p className="text-xs text-[#7a868c] dark:text-zinc-400">
                      Pantau sebaran klaster TBC, Diabetes, dan Hipertensi di 15 Kecamatan &amp; 14 Desa.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#171717] dark:text-white group-hover:text-[#e03153]">
                    Buka <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>

                <Link
                  href="/tatalaksana"
                  className="group p-6 rounded-2xl bg-white/95 dark:bg-zinc-900/95 border border-[#b8bcb3]/60 dark:border-zinc-800 hover:border-[#e03153] transition-all flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="w-9 h-9 rounded-xl bg-[#e7e9eb] text-[#171717] flex items-center justify-center">
                      <FileText className="w-4 h-4 text-[#e03153]" />
                    </div>
                    <h2 className="text-base font-bold text-[#171717] dark:text-white">
                      Data Tatalaksana &amp; Agregat.
                    </h2>
                    <p className="text-xs text-[#7a868c] dark:text-zinc-400">
                      Rekapitulasi diagnosis ICD-10, pengobatan OAT, dan laporan agregat Puskesmas.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#171717] dark:text-white group-hover:text-[#e03153]">
                    Buka <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>

                <Link
                  href="/satusehat"
                  className="group p-6 rounded-2xl bg-white/95 dark:bg-zinc-900/95 border border-[#b8bcb3]/60 dark:border-zinc-800 hover:border-[#e03153] transition-all flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="w-9 h-9 rounded-xl bg-[#e7e9eb] text-[#171717] flex items-center justify-center">
                      <Database className="w-4 h-4 text-[#e03153]" />
                    </div>
                    <h2 className="text-base font-bold text-[#171717] dark:text-white">
                      SATUSEHAT HL7 FHIR.
                    </h2>
                    <p className="text-xs text-[#7a868c] dark:text-zinc-400">
                      Sinkronisasi 2 arah rekam medis nasional Kemenkes RI (IHS: 1000122846).
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#171717] dark:text-white group-hover:text-[#e03153]">
                    Buka <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/tbc"
                  className="group p-6 rounded-2xl bg-white/95 dark:bg-zinc-900/95 border border-[#b8bcb3]/60 dark:border-zinc-800 hover:border-[#e03153] transition-all flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="w-9 h-9 rounded-xl bg-[#171717] text-white flex items-center justify-center">
                      <Stethoscope className="w-4 h-4 text-[#e03153]" />
                    </div>
                    <h2 className="text-base font-bold text-[#171717] dark:text-white">
                      Verifikasi Antrean Foto Toraks.
                    </h2>
                    <p className="text-xs text-[#7a868c] dark:text-zinc-400">
                      Tinjau Zoom X-Ray, Grad-CAM CNN, dan validasi Sesuai / Belum Sesuai ke Peta GIS.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#171717] dark:text-white group-hover:text-[#e03153]">
                    Buka <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>

                <Link
                  href="/gis"
                  className="group p-6 rounded-2xl bg-white/95 dark:bg-zinc-900/95 border border-[#b8bcb3]/60 dark:border-zinc-800 hover:border-[#e03153] transition-all flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="w-9 h-9 rounded-xl bg-[#e7e9eb] text-[#171717] flex items-center justify-center">
                      <MapPin className="w-4 h-4 text-[#e03153]" />
                    </div>
                    <h2 className="text-base font-bold text-[#171717] dark:text-white">
                      Peta GIS Kab. Madiun.
                    </h2>
                    <p className="text-xs text-[#7a868c] dark:text-zinc-400">
                      Pantau klaster kasus TBC Paru terverifikasi di 15 Kecamatan &amp; 14 Desa Jiwan.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#171717] dark:text-white group-hover:text-[#e03153]">
                    Buka <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>

                <Link
                  href="/profile"
                  className="group p-6 rounded-2xl bg-white/95 dark:bg-zinc-900/95 border border-[#b8bcb3]/60 dark:border-zinc-800 hover:border-[#e03153] transition-all flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="w-9 h-9 rounded-xl bg-[#e7e9eb] text-[#171717] flex items-center justify-center">
                      <ShieldCheck className="w-4 h-4 text-[#e03153]" />
                    </div>
                    <h2 className="text-base font-bold text-[#171717] dark:text-white">
                      Profil &amp; Keamanan Akun.
                    </h2>
                    <p className="text-xs text-[#7a868c] dark:text-zinc-400">
                      Perbarui identitas dokter, ganti kata sandi, atau ajukan reset sandi ke Admin.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#171717] dark:text-white group-hover:text-[#e03153]">
                    Buka <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* 4. Two-Column Split: Aktivitas Terakhir + Dark Header Clinical Guide */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 p-6 rounded-2xl bg-white/95 dark:bg-zinc-900/95 border border-[#b8bcb3]/60 dark:border-zinc-800 shadow-xs flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#171717] dark:text-white">
                  Aktivitas terakhir.
                </h3>
                <Link
                  href="/tbc"
                  className="text-xs font-semibold text-[#7a868c] hover:text-[#e03153]"
                >
                  Lihat semua &gt;
                </Link>
              </div>

              <div className="space-y-2.5">
                {recentRecords.length > 0 ? (
                  recentRecords.map((rec) => {
                    const statusText =
                      rec.doctor_feedback === "sesuai"
                        ? "Selesai"
                        : rec.doctor_feedback === "belum_sesuai"
                        ? "Perlu Ulang"
                        : "Antrean";
                    const badgeCls =
                      rec.doctor_feedback === "sesuai"
                        ? "bg-[#e7e9eb] text-[#171717] border-[#b8bcb3]"
                        : rec.doctor_feedback === "belum_sesuai"
                        ? "bg-rose-50 text-[#e03153] border-[#e03153]/30"
                        : "bg-white text-[#7a868c] border-[#b8bcb3]/80";
                    return (
                      <Link
                        key={rec.id}
                        href="/tbc"
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#f5f6f7] dark:bg-zinc-800/70 hover:bg-[#e7e9eb]/80 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-white dark:bg-zinc-900 border border-[#b8bcb3]/50 flex items-center justify-center shrink-0">
                            <ClipboardList className="w-4 h-4 text-[#7a868c]" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#171717] dark:text-white truncate">
                              {rec.patient_name}
                            </p>
                            <p className="text-[11px] text-[#7a868c] truncate">
                              {rec.kecamatan || "Kab. Madiun"} •{" "}
                              {rec.toraks_result || "Skrining Toraks"}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${badgeCls}`}
                        >
                          {statusText}
                        </span>
                      </Link>
                    );
                  })
                ) : (
                  <p className="text-xs text-[#7a868c] py-4">
                    Belum ada antrean scan terbaru hari ini.
                  </p>
                )}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#f5f6f7] dark:bg-zinc-800/60 border border-[#b8bcb3]/50 dark:border-zinc-700 text-xs space-y-1">
              <p className="font-bold text-[#171717] dark:text-white">
                → Langkah selanjutnya.
              </p>
              <p className="text-[11px] text-[#7a868c] dark:text-zinc-400">
                {isDokterParu
                  ? "Verifikasi pasien berstatus Menunggu agar kasus terkonfirmasi langsung terpetakan di Peta GIS."
                  : "Kirim hasil scan foto toraks yang valid ke antrean Dokter Paru dan sinkronkan ke SATUSEHAT."}
              </p>
            </div>
          </div>

          {/* Right Dark-Header Clinical Info Card */}
          <div className="lg:col-span-6 rounded-2xl overflow-hidden bg-white/95 dark:bg-zinc-900/95 border border-[#b8bcb3]/60 dark:border-zinc-800 shadow-xs flex flex-col">
            <div className="bg-[#171717] text-white px-6 py-4">
              <h3 className="text-sm font-bold">Panduan Klinis NUSA Sehati.</h3>
              <p className="text-[11px] text-zinc-400">
                Ringkasan alur verifikasi TBC &amp; pelayanan CKG Puskesmas
              </p>
            </div>
            <ul className="p-6 space-y-3.5 text-xs text-[#4a5258] dark:text-zinc-300 flex-1 flex flex-col justify-center">
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#e03153] mt-1.5 shrink-0" />
                <span>
                  Setiap pasien CKG cukup memindai <strong>e-KTP (2 detik)</strong> untuk menarik riwayat medis otomatis.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#e03153] mt-1.5 shrink-0" />
                <span>
                  Pembacaan X-Ray memakai <strong>Hybrid CNN DenseNet121 × MedGemma 2</strong> sebagai alat bantu skrining awal.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#e03153] mt-1.5 shrink-0" />
                <span>
                  Keputusan diagnosis TBC &amp; terapi OAT tetap diverifikasi oleh <strong>Dokter Paru (Sp.P)</strong> dan tes dahak TCM.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#e03153] mt-1.5 shrink-0" />
                <span>
                  Kasus terverifikasi otomatis terhubung ke <strong>SATUSEHAT FHIR</strong> dan Peta GIS Klaster 4.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* 5. Bottom Callout Banner */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#e7e9eb]/85 dark:bg-zinc-900 border border-[#b8bcb3]/60 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs sm:text-sm font-bold text-[#171717] dark:text-white">
              {isDokterParu
                ? "Ada foto toraks menunggu verifikasi dokter?"
                : "Ada pasien baru datang untuk CKG atau skrining TBC?"}
            </p>
            <p className="text-[11px] text-[#7a868c]">
              {isDokterParu
                ? "Buka modul TBC Toraks untuk memeriksa Zoom X-Ray & Heatmap Grad-CAM."
                : "Mulai dari pemindaian e-KTP atau langsung unggah foto rontgen pasien."}
            </p>
          </div>
          <Link
            href={isDokterParu ? "/tbc" : "/ocr"}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#171717] hover:bg-[#2a2c30] text-white font-bold text-xs shrink-0 transition-all active:scale-95"
          >
            <Stethoscope className="w-3.5 h-3.5 text-[#e03153]" />
            <span>{isDokterParu ? "Verifikasi Sekarang" : "Mulai Sekarang"}</span>
          </Link>
        </div>

        {/* 6. Peta GIS & Rekapitulasi 15 Kecamatan (All Existing Features Preserved) */}
        <JiwanMap />

        <div className="p-6 rounded-2xl liquid-glass border border-[#b8bcb3]/60 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h3 className="font-bold text-base text-[#171717] dark:text-white">
              Rekapitulasi 15 Kecamatan Kabupaten Madiun
            </h3>
            <input
              type="text"
              placeholder="Cari kecamatan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full sm:w-64 px-3 py-1.5 text-xs rounded-xl border border-[#b8bcb3] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#e7e9eb]/60 dark:bg-zinc-900 text-[#171717] dark:text-zinc-200 font-semibold border-b border-[#b8bcb3]/60 dark:border-slate-700">
                <tr>
                  <th className="py-3 px-4">Kecamatan</th>
                  <th className="py-3 px-4">Total Skrining CKG</th>
                  <th className="py-3 px-4">Diabetes (DM)</th>
                  <th className="py-3 px-4">Hipertensi (HT)</th>
                  <th className="py-3 px-4">Indikasi TBC/PPOK</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e7e9eb] dark:divide-zinc-800">
                {filteredRegions.map((r) => (
                  <tr
                    key={r.name}
                    className="hover:bg-[#e7e9eb]/50 dark:hover:bg-zinc-800/40"
                  >
                    <td className="py-3 px-4 font-bold text-[#171717] dark:text-white">
                      Kec. {r.name}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {(r.screened ?? 0).toLocaleString("id-ID")} jiwa
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-[#e03153]">
                      {r.dm_cases ?? 0}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-amber-700">
                      {r.ht_cases ?? 0}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-rose-600">
                      {r.tbc_cases ?? 0}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href="/ocr"
                        className="font-bold text-[#e03153] hover:underline"
                      >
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
