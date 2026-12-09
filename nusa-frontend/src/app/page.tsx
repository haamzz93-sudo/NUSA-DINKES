"use client";

import { useEffect, useState } from "react";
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
import { HeroSlider } from "@/components/landing/HeroSlider";
import { SelfTbcCheck } from "@/components/landing/SelfTbcCheck";
import { useAuth } from "@/lib/auth";
import { fetchApi } from "@/lib/api";
import {
  DEFAULT_LANDING_SETTINGS,
  LandingSettings,
  resolveLandingMediaUrl,
} from "@/lib/landing";

const ALUR_ICONS = [IdCard, Activity, Stethoscope, ShieldCheck];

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
  const heroBg = resolveLandingMediaUrl(cms.hero_bg_url, "/nusa-hero-bg.jpg");

  return (
    <div className="relative min-h-screen flex flex-col">
      <div
        className="fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat opacity-70 dark:opacity-10 dark:saturate-50 pointer-events-none"
        style={{ backgroundImage: `url('${pageBg}')` }}
      />
      <div className="fixed inset-0 -z-10 bg-gradient-to-b from-[#f4f8fc]/45 via-[#f4f8fc]/20 to-[#f4f8fc]/70 dark:from-[#060d18]/90 dark:via-[#08101c]/85 dark:to-[#08101c]/95 pointer-events-none" />

      {/* Dedicated Hero Band with its own background */}
      <section
        id="hero"
        className="scroll-mt-24 relative w-full min-h-[calc(100vh-5.5rem)] flex items-center border-b border-sky-200/60 dark:border-sky-900/50 overflow-hidden"
      >
        <div
          className="absolute inset-0 -z-10 bg-cover bg-center bg-no-repeat opacity-90 dark:opacity-15 dark:saturate-50 pointer-events-none"
          style={{ backgroundImage: `url('${heroBg}')` }}
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#f4f8fc]/90 via-[#f4f8fc]/65 to-transparent dark:from-[#07111f]/95 dark:via-[#0a192f]/80 dark:to-[#08101c]/65 pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-20 -z-10 bg-gradient-to-b from-transparent to-[#f4f8fc] dark:to-[#08101c] pointer-events-none" />
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-12">
          <HeroSlider cms={cms} isLoggedIn={Boolean(user)} />
        </div>
      </section>

      <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      {/* Self-Check TBC Section (Public, managed by Staff/Admin) */}
      <motion.div
        id="cek-tbc"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="scroll-mt-24"
      >
        <SelfTbcCheck />
      </motion.div>

      {/* 4-Step Patient Flow */}
      <motion.section
        id="alur"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="scroll-mt-24 space-y-5"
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
          {cms.alur_items.map((item, idx) => {
            const Icon = ALUR_ICONS[idx % ALUR_ICONS.length];
            return (
              <div
                key={`${item.step}-${idx}`}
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
        className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        <div className="lg:col-span-5 p-6 rounded-2xl liquid-glass space-y-4">
          <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400 font-bold text-xs uppercase">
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

        <div className="lg:col-span-7 p-6 rounded-2xl liquid-glass border-l-4 border-l-sky-600 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
          <div className="sm:col-span-7 space-y-4">
            <span className="inline-block px-3 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300">
              {cms.portal_badge}
            </span>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {cms.portal_title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {cms.portal_desc}
            </p>
            <div className="pt-1">
              <Link
                href={user ? "/dashboard" : "/login"}
                className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-sky-600 hover:bg-sky-700 hover:-translate-y-0.5 active:scale-[0.98] text-white font-bold text-xs transition-all shadow-md shadow-sky-600/20"
              >
                <span>{user ? "Buka Panel Petugas" : "Login Pegawai Kesehatan / Admin"}</span>
                <ArrowRight className="w-4 h-4 text-sky-200 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
          <div className="sm:col-span-5">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-sky-200/70 dark:border-sky-800/60 shadow-md bg-sky-50 dark:bg-slate-900">
              <img
                src="/nusa-char-guide.jpg"
                alt="Layanan Panduan Petugas Kesehatan NUSA Sehati"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
              />
            </div>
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
        className="scroll-mt-24 space-y-4"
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
    </div>
  );
}
