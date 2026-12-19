"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Activity, HeartPulse, Stethoscope } from "lucide-react";

const HOTSPOTS = {
  lungs: {
    id: "lungs",
    title: "Paru-Paru & Toraks (TBC)",
    metric: "AI Scan Toraks",
    detail: "Deteksi dini bercak infiltrat, kavitas lobus superior, dan skoring gejala batuk ≥ 2 minggu.",
    badge: "Klaster 4 Surveilans",
  },
  heart: {
    id: "heart",
    title: "Kardiovaskular (Hipertensi)",
    metric: "137+ Kasus Terpantau",
    detail: "Pemantauan tekanan darah sistolik/diastolik serta tata laksana Prolanis di 15 Kecamatan.",
    badge: "Klaster 3 PTM",
  },
  metabolic: {
    id: "metabolic",
    title: "Metabolik (Diabetes Melitus)",
    metric: "GDS / GDP Terpadu",
    detail: "Skrining gula darah sewaktu & puasa dalam program Cek Kesehatan Gratis (CKG).",
    badge: "Prioritas Nasional",
  },
} as const;

export function AnatomyHeroVisual() {
  const [activeSpot, setActiveSpot] = useState<keyof typeof HOTSPOTS>("lungs");
  const current = HOTSPOTS[activeSpot];

  return (
    <div className="relative rounded-3xl bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 p-5 sm:p-6 border border-sky-400/25 shadow-2xl overflow-hidden text-white">
      {/* Subtle clinical grid background */}
      <div
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(56,189,248,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.22) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Top HUD */}
      <div className="relative z-10 flex items-center justify-between text-[11px] mb-3">
        <span className="px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 font-mono text-[#e7e9eb] font-semibold">
          NUSA ANATOMY SCANNER
        </span>
        <span className="flex items-center gap-1.5 text-white/90 font-mono">
          <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
          Interactive Mode
        </span>
      </div>

      {/* Central 3D Hologram Anatomy Scanner Image */}
      <div className="relative h-64 rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center border border-sky-400/20">
        <img
          src="/nusa-anatomy-scanner.jpg"
          alt="NUSA Anatomy Scanner 3D"
          className="w-full h-full object-cover opacity-90"
        />
        {/* Animated vertical scan beam */}
        <motion.div
          animate={{ y: [-95, 95, -95] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-x-4 h-0.5 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_14px_#38bdf8] z-20 pointer-events-none"
        />

        {/* Interactive Hotspot Buttons */}
        <button
          type="button"
          onClick={() => setActiveSpot("lungs")}
          className={`absolute top-8 left-3 sm:left-6 px-2.5 py-1.5 rounded-full backdrop-blur-md text-[11px] font-bold flex items-center gap-1.5 transition-all border ${
            activeSpot === "lungs"
              ? "bg-[#e03153] text-white border-white/60 shadow-lg scale-105"
              : "bg-white/10 text-white border-white/20 hover:bg-white/20"
          }`}
        >
          <Stethoscope className="w-3.5 h-3.5" />
          <span>Paru (TBC)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSpot("heart")}
          className={`absolute top-24 right-2 sm:right-5 px-2.5 py-1.5 rounded-full backdrop-blur-md text-[11px] font-bold flex items-center gap-1.5 transition-all border ${
            activeSpot === "heart"
              ? "bg-[#e03153] text-white border-white/60 shadow-lg scale-105"
              : "bg-white/10 text-white border-white/20 hover:bg-white/20"
          }`}
        >
          <HeartPulse className="w-3.5 h-3.5" />
          <span>Hipertensi</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSpot("metabolic")}
          className={`absolute bottom-4 left-4 sm:left-8 px-2.5 py-1.5 rounded-full backdrop-blur-md text-[11px] font-bold flex items-center gap-1.5 transition-all border ${
            activeSpot === "metabolic"
              ? "bg-[#e03153] text-white border-white/60 shadow-lg scale-105"
              : "bg-white/10 text-white border-white/20 hover:bg-white/20"
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Diabetes (DM)</span>
        </button>
      </div>

      {/* Liquid Glass Info Panel */}
      <motion.div
        key={activeSpot}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative z-10 mt-2 p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-xs space-y-1"
      >
        <div className="flex items-center justify-between">
          <span className="font-bold text-[#e7e9eb]">{current.title}</span>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-sky-950/80 text-white/90 border border-sky-400/30">
            {current.badge}
          </span>
        </div>
        <p className="text-slate-200 text-[11px] leading-relaxed">{current.detail}</p>
      </motion.div>
    </div>
  );
}
