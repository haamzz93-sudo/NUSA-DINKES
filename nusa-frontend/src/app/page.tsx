"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  Calendar,
  Clock,
  LogIn,
  MapPin,
  ShieldCheck,
  Stethoscope,
  ArrowRight,
  IdCard,
} from "lucide-react";
import JiwanMap from "@/components/gis/JiwanMap";
import { AnatomyHeroVisual } from "@/components/landing/AnatomyHeroVisual";
import { SelfTbcCheck } from "@/components/landing/SelfTbcCheck";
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
    title: "Cek Mandiri & Toraks TBC",
    desc: "Lakukan skrining gejala atau unggah foto rontgen toraks untuk deteksi dini TB Paru serta tindak lanjut cepat.",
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
    <div className="relative min-h-screen flex flex-col">
      <div
        className="fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat opacity-80 dark:opacity-20 pointer-events-none"
        style={{ backgroundImage: "url('/nusa-bg.jpg')" }}
      />

      {/* Dedicated Hero Band with its own background */}
      <section
        id="hero"
        className="relative w-full border-b border-sky-200/70 dark:border-sky-900/60 overflow-hidden"
      >
        <div
          className="absolute inset-0 -z-10 bg-cover bg-center bg-no-repeat opacity-95 dark:opacity-20 pointer-events-none"
          style={{ backgroundImage: "url('/nusa-hero-bg.jpg')" }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          {/* Interactive Medical Hero (BioDigital / BodyInteract / BukuSaku inspired) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
      >
        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200 text-xs font-bold border border-sky-200 dark:border-sky-800">
            <span className="w-2 h-2 rounded-full bg-sky-600 animate-pulse" />
            <span>Dinas Kesehatan Kab. Madiun • NUSA Sehati</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.15]">
            Cek Kesehatan Gratis &amp; Deteksi Dini TBC <span className="text-sky-600 dark:text-sky-400">Kabupaten Madiun</span>
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
            Portal layanan kesehatan masyarakat terintegrasi <strong>SATUSEHAT</strong>. Lakukan <strong>Cek Mandiri TBC</strong>, lihat jadwal Puskesmas Jiwan, dan pantau peta sebaran kesehatan di 15 Kecamatan Kabupaten Madiun.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href="#cek-tbc"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-sky-600 hover:bg-sky-700 hover:-translate-y-0.5 active:scale-[0.98] text-white font-bold text-xs sm:text-sm transition-all shadow-md shadow-sky-600/20"
            >
              <Stethoscope className="w-4 h-4" />
              <span>Cek Mandiri TBC Sekarang</span>
            </a>
            <Link
              href={user ? "/dashboard" : "/login"}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full liquid-glass hover:bg-sky-50 dark:hover:bg-sky-950/50 hover:-translate-y-0.5 active:scale-[0.98] text-slate-800 dark:text-white font-bold text-xs sm:text-sm transition-all"
            >
              <LogIn className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>{user ? "Masuk Panel Petugas" : "Login Petugas / Admin"}</span>
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-3">
            <div className="p-3 rounded-2xl liquid-glass">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Sasaran CKG</span>
              <span className="text-lg sm:text-xl font-bold font-mono text-sky-700 dark:text-sky-300">449.035</span>
            </div>
            <div className="p-3 rounded-2xl liquid-glass">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Wilayah GIS</span>
              <span className="text-lg sm:text-xl font-bold font-mono text-sky-700 dark:text-sky-300">15 Kec.</span>
            </div>
            <div className="p-3 rounded-2xl liquid-glass">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Kuota Harian</span>
              <span className="text-lg sm:text-xl font-bold font-mono text-slate-800 dark:text-slate-200">500/hr</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <AnatomyHeroVisual />
        </div>
          </motion.div>
        </div>
      </section>

      <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      {/* Self-Check TBC Section (Public, managed by Staff/Admin) */}
      <SelfTbcCheck />

      {/* 4-Step Patient Flow */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-5"
      >
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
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
                className="p-5 rounded-2xl liquid-glass hover:-translate-y-0.5 transition-all space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-sky-600 text-white font-mono font-bold text-xs">
                    {item.step}
                  </span>
                  <Icon className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </motion.section>

      {/* Schedule & Staff Portal */}
      <motion.section
        id="jadwal"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        <div className="lg:col-span-5 p-6 rounded-2xl liquid-glass space-y-4">
          <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400 font-bold text-xs uppercase">
            <Clock className="w-4 h-4" />
            <span>Jadwal Layanan CKG</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Puskesmas Jiwan (Kab. Madiun)
          </h2>
          <div className="space-y-2.5 pt-1">
            {JADWAL_LAYANAN.map((j) => (
              <div
                key={j.hari}
                className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{j.hari}</p>
                  <p className="text-sky-600 dark:text-sky-400 font-mono">{j.jam}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200 font-bold text-[11px]">
                  {j.kuota}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 p-6 rounded-2xl liquid-glass border-l-4 border-l-sky-600 space-y-4">
          <span className="inline-block px-3 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300">
            Khusus Pegawai Kesehatan &amp; Admin
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Portal Pengelolaan Petugas Puskesmas &amp; Admin Dinas Kesehatan
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Seluruh hasil <strong>Cek Mandiri TBC</strong>, pendaftaran <strong>e-KTP OCR</strong>, <strong>Tatalaksana Pasien</strong>, <strong>Sinkronisasi SATUSEHAT</strong>, dan pengaturan <strong><code>.env</code></strong> dikelola secara aman oleh petugas kesehatan &amp; administrator setelah login.
          </p>
          <div className="pt-1">
            <Link
              href={user ? "/dashboard" : "/login"}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-sky-600 hover:bg-sky-700 hover:-translate-y-0.5 active:scale-[0.98] text-white font-bold text-xs transition-all shadow-md shadow-sky-600/20"
            >
              <span>{user ? "Buka Panel Petugas" : "Login Pegawai Kesehatan / Admin"}</span>
              <ArrowRight className="w-4 h-4 text-sky-200" />
            </Link>
          </div>
        </div>
      </motion.section>

      {/* Public GIS Map Section */}
      <motion.section
        id="peta"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-4"
      >
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            Transparansi Kesehatan Daerah
          </span>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
            <MapPin className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            Peta Sebaran Program Kesehatan Kabupaten Madiun
          </h2>
        </div>

        <JiwanMap />
      </motion.section>
      </div>

      {/* Matching Homepage Footer */}
      <footer className="mt-10 border-t border-sky-300/40 dark:border-sky-800/60 bg-gradient-to-r from-sky-800 via-sky-900 to-blue-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img
              src="/nusa-logo.jpg"
              alt="Logo NUSA Sehati"
              className="w-10 h-10 rounded-xl object-cover bg-white shadow-sm"
            />
            <div>
              <p className="font-bold text-sm tracking-tight">
                NUSA Sehati • Dinas Kesehatan Kab. Madiun
              </p>
              <p className="text-xs text-sky-200">
                Puskesmas Jiwan • Integrasi SATUSEHAT Kemenkes RI &amp; Surveilans TBC
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-sky-100">
            <a href="#hero" className="hover:text-white transition-colors">
              Beranda
            </a>
            <a href="#cek-tbc" className="hover:text-white transition-colors">
              Cek Mandiri TBC
            </a>
            <a href="#jadwal-ckg" className="hover:text-white transition-colors">
              Jadwal CKG
            </a>
            <a href="#peta-kesehatan" className="hover:text-white transition-colors">
              Peta Kesehatan
            </a>
            <Link
              href="/login"
              className="px-3.5 py-1.5 rounded-full bg-white text-sky-800 font-bold hover:bg-sky-50 transition-colors"
            >
              Login Petugas
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
