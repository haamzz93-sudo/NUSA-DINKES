"use client";

import Link from "next/link";
import {
  Activity,
  Calendar,
  CheckCircle2,
  Clock,
  LogIn,
  MapPin,
  ShieldCheck,
  Stethoscope,
  ArrowRight,
  IdCard,
} from "lucide-react";
import JiwanMap from "@/components/gis/JiwanMap";
import { useAuth } from "@/lib/auth";

const JADWAL_LAYANAN = [
  { hari: "Senin - Kamis", jam: "08.00 - 15.00 WIB", kuota: "500 Peserta/Hari" },
  { hari: "Jumat - Sabtu", jam: "08.00 - 15.00 WIB", kuota: "500 Peserta/Hari" },
  { hari: "Minggu", jam: "08.00 - 16.00 WIB", kuota: "500 Peserta/Hari" },
];

const ALUR_PASIEN = [
  {
    step: "01",
    title: "Bawa e-KTP Asli",
    desc: "Datang ke Puskesmas Jiwan atau Posyandu membawa e-KTP. Pendaftaran dilakukan 2 detik tanpa isi formulir berulang.",
    icon: IdCard,
  },
  {
    step: "02",
    title: "Cek Kesehatan Gratis (CKG)",
    desc: "Pemeriksaan tekanan darah, gula darah, indeks massa tubuh, serta skrining faktor risiko sesuai kelompok usia.",
    icon: Activity,
  },
  {
    step: "03",
    title: "Skrining TBC & Foto Toraks",
    desc: "Pemeriksaan gejala batuk dan rontgen toraks berbantuan AI untuk deteksi dini TB Paru serta tindak lanjut cepat.",
    icon: Stethoscope,
  },
  {
    step: "04",
    title: "Terhubung ke SATUSEHAT",
    desc: "Hasil pemeriksaan tercatat otomatis pada rekam medis nasional SATUSEHAT dan dipetakan untuk program pencegahan daerah.",
    icon: ShieldCheck,
  },
];

export default function PublicLandingPage() {
  const { user } = useAuth();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      {/* Hero Section for Citizens / Patients */}
      <section className="rounded-3xl bg-gradient-to-br from-green-800 via-green-700 to-green-900 text-white p-6 sm:p-10 shadow-xl border-b-4 border-yellow-400">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-400 text-green-950 text-xs font-bold">
              <span>Layanan Resmi Masyarakat • Dinas Kesehatan Kab. Madiun</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              Cek Kesehatan Gratis (CKG) &amp; Skrining TBC Terpadu Kab. Madiun
            </h1>
            <p className="text-sm sm:text-base text-green-50/90 leading-relaxed max-w-2xl">
              Portal informasi kesehatan masyarakat <strong>NUSA Sehati</strong>. Cek jadwal layanan Puskesmas Jiwan, alur pemeriksaan cukup membawa e-KTP, serta pantau peta kesehatan masyarakat di 15 Kecamatan Kabupaten Madiun.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="#jadwal"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-green-950 font-bold text-xs sm:text-sm transition-colors shadow-md"
              >
                <Calendar className="w-4 h-4" />
                <span>Lihat Jadwal Layanan</span>
              </a>
              <Link
                href={user ? "/dashboard" : "/login"}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm border border-white/30 transition-colors"
              >
                <LogIn className="w-4 h-4 text-yellow-300" />
                <span>{user ? "Masuk Panel Petugas" : "Login Pegawai Kesehatan / Admin"}</span>
              </Link>
            </div>
          </div>

          {/* Public Info Highlights */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3 text-slate-900">
            <div className="p-4 rounded-2xl bg-white shadow-md border-l-4 border-yellow-400">
              <span className="text-[11px] font-semibold text-slate-500 block">Sasaran Terlayani</span>
              <span className="text-2xl font-bold font-mono text-green-800 mt-1 block">449.035</span>
              <span className="text-[11px] text-green-700 font-medium">Warga Kab. Madiun</span>
            </div>
            <div className="p-4 rounded-2xl bg-white shadow-md border-l-4 border-green-600">
              <span className="text-[11px] font-semibold text-slate-500 block">Cakupan Wilayah</span>
              <span className="text-2xl font-bold font-mono text-green-800 mt-1 block">15 Kec.</span>
              <span className="text-[11px] text-green-700 font-medium">Terintegrasi SATUSEHAT</span>
            </div>
            <div className="col-span-2 p-4 rounded-2xl bg-green-950/60 text-white border border-green-500/40">
              <div className="flex items-center gap-2 text-xs font-bold text-yellow-300 mb-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>Syarat Pemeriksaan untuk Pasien</span>
              </div>
              <p className="text-xs text-green-100 leading-relaxed">
                Cukup bawa <strong>e-KTP / KIA</strong> saat berkunjung ke Puskesmas atau Posyandu. Data riwayat kesehatan langsung tersambung otomatis.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Patient Flow */}
      <section className="space-y-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-yellow-400">
            Panduan Masyarakat
          </span>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Alur Layanan Pasien di Puskesmas
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ALUR_PASIEN.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="p-5 rounded-2xl liquid-glass border border-green-200 dark:border-green-900 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-green-700 text-yellow-300 font-mono font-bold text-xs">
                    {item.step}
                  </span>
                  <Icon className="w-5 h-5 text-green-700 dark:text-green-400" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Schedule Section */}
      <section id="jadwal" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 p-6 rounded-2xl liquid-glass border border-green-200 dark:border-green-900 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-green-700 dark:text-yellow-400 font-bold text-xs uppercase">
            <Clock className="w-4 h-4" />
            <span>Jadwal Layanan CKG</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Puskesmas Jiwan (Kab. Madiun)
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Layanan Cek Kesehatan Gratis dan Skrining TBC tersedia setiap hari kerja hingga akhir pekan dengan kuota 500 peserta per hari.
          </p>

          <div className="space-y-2.5 pt-2">
            {JADWAL_LAYANAN.map((j) => (
              <div
                key={j.hari}
                className="p-3 rounded-xl bg-green-50/70 dark:bg-green-950/30 border border-green-200 dark:border-green-800 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{j.hari}</p>
                  <p className="text-green-700 dark:text-green-400 font-mono">{j.jam}</p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-yellow-400 text-green-950 font-bold text-[11px]">
                  {j.kuota}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Staff / Admin Portal Callout */}
        <div className="lg:col-span-7 p-6 rounded-2xl liquid-glass border-l-4 border-l-yellow-400 border border-green-200 dark:border-green-900 shadow-sm space-y-4">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300">
            Akses Khusus Tenaga Kesehatan &amp; Admin
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Portal Operasional Pegawai Kesehatan &amp; Administrator
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Tenaga kesehatan Puskesmas dan Admin Dinas Kesehatan wajib masuk terlebih dahulu untuk mengakses modul <strong>Pendaftaran e-KTP OCR</strong>, <strong>Scan Foto Toraks TBC</strong>, <strong>Tatalaksana Pasien</strong>, <strong>Sinkronisasi SATUSEHAT</strong>, dan <strong>Manajemen Konfigurasi (.env)</strong>.
          </p>
          <div className="pt-2">
            <Link
              href={user ? "/dashboard" : "/login"}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-700 hover:bg-green-800 text-white font-bold text-xs transition-colors shadow-sm border-b-2 border-yellow-400"
            >
              <span>{user ? "Buka Panel Pegawai" : "Masuk ke Portal Pegawai / Admin"}</span>
              <ArrowRight className="w-4 h-4 text-yellow-300" />
            </Link>
          </div>
        </div>
      </section>

      {/* Public GIS Map Section */}
      <section id="peta" className="space-y-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-yellow-400">
            Transparansi Kesehatan Daerah
          </span>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
            <MapPin className="w-5 h-5 text-green-700 dark:text-yellow-400" />
            Peta Sebaran Program Kesehatan Kabupaten Madiun
          </h2>
        </div>

        <JiwanMap />
      </section>
    </div>
  );
}
