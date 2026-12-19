"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Clock,
  MapPin,
  ArrowRight,
} from "lucide-react";
import JiwanMap from "@/components/gis/JiwanMap";
import { NusaCrowdHero } from "@/components/ui/nusa-crowd-hero";
import { SelfTbcCheck } from "@/components/landing/SelfTbcCheck";
import { Puskesmas3DFlow } from "@/components/landing/Puskesmas3DFlow";
import { NusaPipelineBeam } from "@/components/landing/NusaPipelineBeam";
import { BenchmarkEvidenceSection } from "@/components/landing/BenchmarkEvidenceSection";
import { CinematicFooter } from "@/components/ui/motion-footer";
import { AnimatedDotBackdrop } from "@/components/ui/21st-motion";
import { ContainerScroll } from "@/components/ui/container-scroll-animation";
import { Scroll3DSection } from "@/components/ui/scroll-3d-section";
import { PeelSticker } from "@/components/ui/peel-sticker";
import { useAuth } from "@/lib/auth";
import { fetchApi } from "@/lib/api";
import {
  DEFAULT_LANDING_SETTINGS,
  LandingSettings,
  resolveLandingMediaUrl,
} from "@/lib/landing";

export default function PublicLandingPage() {
  const { user } = useAuth();
  const [cms, setCms] = useState<LandingSettings>(DEFAULT_LANDING_SETTINGS);

  useEffect(() => {
    fetchApi<{ settings?: Partial<LandingSettings> }>("/landing/settings").then((res) => {
      if (res?.settings) {
        setCms((prev) => ({ ...prev, ...res.settings }));
      }
    });
  }, []);

  const pageBg = resolveLandingMediaUrl(cms.page_bg_url, "/nusa-bg.jpg");

  return (
    <div className="relative min-h-screen flex flex-col">
      {/* Light mode background */}
      <div
        className="fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat opacity-70 dark:hidden pointer-events-none"
        style={{ backgroundImage: `url('${pageBg}')` }}
      />
      {/* Dark mode obsidian background */}
      <div
        className="fixed inset-0 -z-10 hidden dark:block bg-cover bg-center bg-no-repeat opacity-85 pointer-events-none"
        style={{ backgroundImage: "url('/nusa-bg-dark.jpg')" }}
      />
      <div className="fixed inset-0 -z-10 bg-gradient-to-b from-[#f5f6f7]/50 via-[#e7e9eb]/25 to-[#f5f6f7]/75 dark:from-[#09090b]/45 dark:via-[#09090b]/35 dark:to-[#09090b]/60 pointer-events-none" />

      {/* Animated Crowd Hero (Pasien <-> Nakes & AI) */}
      <NusaCrowdHero isLoggedIn={Boolean(user)} />

      <div className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      <AnimatedDotBackdrop />
      {/* Self-Check TBC Section with 3D ContainerScroll */}
      <div id="cek-tbc" className="scroll-mt-24">
        <ContainerScroll
          titleComponent={
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-[#e03153]">
                Skrining Mandiri Masyarakat (Gratis)
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#171717] dark:text-white tracking-tight">
                Cek Mandiri TBC &amp; Scan Foto Toraks 3D
              </h2>
            </div>
          }
        >
          <SelfTbcCheck />
        </ContainerScroll>
      </div>

      {/* 4-Step 3D Isometric Puskesmas Flow (Three.js Diorama) */}
      <Scroll3DSection tilt={6}>
        <Puskesmas3DFlow steps={cms.alur_items} />
      </Scroll3DSection>

      {/* Schedule & Staff Portal */}
      <motion.section
        id="jadwal"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        <div className="lg:col-span-5 p-6 rounded-2xl liquid-glass space-y-4">
          <div className="flex items-center gap-2 text-[#e03153] dark:text-[#e03153] font-bold text-xs uppercase">
            <Clock className="w-4 h-4" />
            <span>{cms.jadwal_title}</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {cms.jadwal_subtitle}
          </h2>
          <div className="space-y-2.5 pt-1">
            {cms.jadwal_items.map((j, idx) => (
              <div
                key={`${j.hari}-${idx}`}
                className="p-3 rounded-xl bg-[#e7e9eb]/70 dark:bg-zinc-900/30 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{j.hari}</p>
                  <p className="text-[#e03153] dark:text-[#e03153] font-mono">{j.jam}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#e7e9eb] text-[#171717] dark:bg-zinc-900 dark:text-white/90 font-bold text-[11px]">
                  {j.kuota}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 p-6 rounded-2xl liquid-glass border-l-4 border-l-[#e03153] grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
          <div className="sm:col-span-7 space-y-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
              {cms.portal_badge}
            </p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {cms.portal_title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {cms.portal_desc}
            </p>
            <div className="pt-1">
              <Link
                href={user ? "/dashboard" : "/login"}
                className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full liquid-btn-primary font-bold text-xs"
              >
                <span>{user ? "Buka Panel Petugas" : "Login Pegawai Kesehatan / Admin"}</span>
                <ArrowRight className="w-4 h-4 text-white/90 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
          <div className="sm:col-span-5">
            <PeelSticker
              src="/nusa-char-guide-v2.jpg"
              alt="Layanan Panduan Petugas Kesehatan NUSA Sehati"
              className="aspect-[4/3] w-full"
              backLabel="CKG"
            />
          </div>
        </div>
      </motion.section>

      {/* Public GIS Map Section */}
      <Scroll3DSection id="peta" tilt={5} className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#e03153] dark:text-[#e03153]">
              Transparansi Kesehatan Daerah
            </span>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
              <MapPin className="w-5 h-5 text-[#e03153] dark:text-[#e03153]" />
              Peta Sebaran Program Kesehatan Kabupaten Madiun
            </h2>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-2xl liquid-glass border border-[#b8bcb3]/80 dark:border-white/15 shrink-0 max-w-sm">
            <PeelSticker
              src="/nusa-slide-3-v2.jpg"
              alt="Ilustrasi Peta Spasial GIS NUSA Sehati"
              className="w-18 h-16 shrink-0"
              backLabel="GIS 3D"
            />
            <div className="text-[11px] leading-snug">
              <p className="font-bold text-slate-900 dark:text-white">Surveilans Spasial Real-Time</p>
              <p className="text-slate-600 dark:text-slate-300">
                Pantau klaster TBC, DM &amp; Hipertensi di <strong>15 Kec.</strong> &amp; <strong>14 Desa Jiwan</strong>.
              </p>
            </div>
          </div>
        </div>

        <JiwanMap />
      </Scroll3DSection>

      {/* Technical Architecture & Clinical Benchmark Evidence */}
      <Scroll3DSection tilt={9}>
        <NusaPipelineBeam />
      </Scroll3DSection>

      <Scroll3DSection tilt={8}>
        <BenchmarkEvidenceSection />
      </Scroll3DSection>
      </div>

      <CinematicFooter />
    </div>
  );
}
