"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, LogIn, MapPin, Stethoscope, IdCard, ShieldCheck } from "lucide-react";
import { LandingSettings } from "@/lib/landing";
import { AnatomyHeroVisual } from "@/components/landing/AnatomyHeroVisual";

interface HeroSliderProps {
  cms: LandingSettings;
  isLoggedIn: boolean;
}

export function HeroSlider({ cms, isLoggedIn }: HeroSliderProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const slides = [
    {
      id: "anatomy-scanner",
      badge: cms.hero_badge,
      title: cms.hero_title,
      highlight: cms.hero_highlight,
      description: cms.hero_description,
      ctaLabel: cms.hero_cta_primary,
      ctaHref: "#cek-tbc",
      ctaIcon: Stethoscope,
      isAnatomy: true,
      image: "/nusa-slide-1.jpg",
      imageAlt: "NUSA Anatomy Scanner",
      tag: "Interactive Mode • Klaster 4",
    },
    {
      id: "ckg-tbc",
      badge: "Deteksi Dini TBC • Skrining Foto Rontgen Paru",
      title: "Skrining Foto Toraks &",
      highlight: "Pelacakan Kontak TB",
      description:
        "Unggah foto rontgen toraks untuk pembacaan awal kondisi paru & penanda area fokus, langsung terhubung ke antrean Puskesmas Jiwan.",
      ctaLabel: "Cek Mandiri TBC Sekarang",
      ctaHref: "#cek-tbc",
      ctaIcon: ShieldCheck,
      isAnatomy: false,
      image: "/nusa-slide-1.jpg",
      imageAlt: "Cek Kesehatan Gratis & Deteksi Dini TBC NUSA Sehati",
      tag: "Klaster 4 • Skrining Rontgen Paru",
    },
    {
      id: "ocr-triage",
      badge: "Layanan Cepat Puskesmas Jiwan • Tanpa Antre Panjang",
      title: "Pendaftaran e-KTP 2 Detik &",
      highlight: "Asisten Triase Kesehatan",
      description:
        "Cukup bawa e-KTP asli saat datang ke Puskesmas Jiwan atau Posyandu. Riwayat skrining otomatis terbaca dan terhubung langsung ke SATUSEHAT Kemenkes.",
      ctaLabel: "Lihat Alur Layanan",
      ctaHref: "#alur",
      ctaIcon: IdCard,
      isAnatomy: false,
      image: "/nusa-slide-2.jpg",
      imageAlt: "Pendaftaran e-KTP OCR & Smart-Triage NUSA Sehati",
      tag: "Pendaftaran Cepat e-KTP",
    },
  ];

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  const current = slides[index];
  const CtaIcon = current.ctaIcon;

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Top Interactive Slide Switcher Bar (Always visible above the fold) */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-full bg-[#e7e9eb]/90 dark:bg-zinc-900 border border-[#b8bcb3]/70 dark:border-zinc-800">
          {[
            { label: "01 • Scanner Anatomi", icon: Stethoscope },
            { label: "02 • Skrining TBC & X-Ray", icon: ShieldCheck },
            { label: "03 • e-KTP OCR 2 Detik", icon: IdCard },
          ].map((tab, idx) => {
            const TabIcon = tab.icon;
            const active = idx === index;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => setIndex(idx)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all duration-200 cursor-pointer ${
                  active
                    ? "bg-[#171717] text-white dark:bg-white dark:text-zinc-900 shadow-sm"
                    : "text-[#7a868c] dark:text-zinc-300 hover:bg-white/80 dark:hover:bg-zinc-800/70"
                }`}
              >
                <TabIcon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="hidden sm:flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Slide sebelumnya"
            onClick={() => setIndex((prev) => (prev - 1 + slides.length) % slides.length)}
            className="p-2 rounded-full liquid-glass hover:bg-[#e03153] hover:text-white text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 px-1">
            {index + 1}/{slides.length}
          </span>
          <button
            type="button"
            aria-label="Slide berikutnya"
            onClick={() => setIndex((prev) => (prev + 1) % slides.length)}
            className="p-2 rounded-full liquid-glass hover:bg-[#e03153] hover:text-white text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          {/* Left Copy & Animated Buttons */}
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#e7e9eb]/90 dark:bg-zinc-900 text-[#171717] dark:text-zinc-100 text-xs font-semibold border border-[#b8bcb3]/70 dark:border-zinc-800">
              <span className="w-2 h-2 rounded-full bg-[#e03153] animate-pulse" />
              <span>{current.badge}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#171717] dark:text-white leading-[1.15]">
              {current.title}{" "}
              <span className="text-[#e03153] sm:whitespace-nowrap">
                {current.highlight}
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#7a868c] dark:text-zinc-300 leading-relaxed max-w-xl">
              {current.description}
            </p>

            {/* Medical Express 1 + 21st.dev CTA buttons */}
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={current.ctaHref}
                className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#e03153] hover:bg-[#c82646] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] text-white font-semibold text-xs sm:text-sm transition-all duration-300 shadow-lg shadow-[#e03153]/25"
              >
                <CtaIcon className="w-4 h-4 shrink-0" />
                <span>{current.ctaLabel}</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1.5" />
              </a>

              <Link
                href={isLoggedIn ? "/dashboard" : "/login"}
                className="group inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white dark:bg-zinc-900 border border-[#b8bcb3] dark:border-zinc-700 hover:bg-[#e7e9eb] dark:hover:bg-zinc-800 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] text-[#171717] dark:text-white font-semibold text-xs sm:text-sm transition-all duration-300 shadow-xs"
              >
                <LogIn className="w-4 h-4 text-[#e03153] transition-transform duration-300 group-hover:translate-x-0.5" />
                <span>{isLoggedIn ? "Masuk Panel Petugas" : cms.hero_cta_secondary}</span>
              </Link>
            </div>

            {/* 3 Summary Cards */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="p-3 rounded-2xl liquid-glass hover:-translate-y-0.5 transition-transform duration-200">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {cms.hero_stat_1_label}
                </span>
                <span className="text-lg sm:text-xl font-bold font-mono text-[#171717] dark:text-[#e7e9eb]">
                  {cms.hero_stat_1_value}
                </span>
              </div>
              <div className="p-3 rounded-2xl liquid-glass hover:-translate-y-0.5 transition-transform duration-200">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {cms.hero_stat_2_label}
                </span>
                <span className="text-lg sm:text-xl font-bold font-mono text-[#171717] dark:text-[#e7e9eb]">
                  {cms.hero_stat_2_value}
                </span>
              </div>
              <div className="p-3 rounded-2xl liquid-glass hover:-translate-y-0.5 transition-transform duration-200">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {cms.hero_stat_3_label}
                </span>
                <span className="text-lg sm:text-xl font-bold font-mono text-slate-800 dark:text-slate-200">
                  {cms.hero_stat_3_value}
                </span>
              </div>
            </div>
          </div>

          {/* Right Slide Visual (Interactive Anatomy Scanner on Slide 1, Illustrations on Slides 2-4) */}
          <div className="lg:col-span-6 flex items-center justify-center">
            {current.isAnatomy ? (
              <div className="w-full">
                <AnatomyHeroVisual />
              </div>
            ) : (
              <motion.div
                initial={{ scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="relative w-full max-w-[520px] rounded-3xl overflow-hidden liquid-glass p-2.5 shadow-2xl shadow-sky-900/10 dark:shadow-black/40"
              >
                <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#e7e9eb]/60 dark:bg-slate-900">
                  <img
                    src={current.image}
                    alt={current.imageAlt}
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                  />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-950/70 backdrop-blur-md border border-white/15 text-white text-[11px]">
                    <span className="font-semibold truncate">{current.tag}</span>
                    <span className="font-mono text-[#e7e9eb] shrink-0">
                      {index + 1} / {slides.length}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Bottom Pagination Dots */}
      <div className="mt-4 flex items-center justify-center lg:justify-start gap-2">
        {slides.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            aria-label={`Slide ${idx + 1}`}
            onClick={() => setIndex(idx)}
            className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
              idx === index
                ? "w-8 bg-[#e03153] dark:bg-sky-400"
                : "w-2 bg-slate-300 dark:bg-slate-700 hover:bg-sky-400"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
