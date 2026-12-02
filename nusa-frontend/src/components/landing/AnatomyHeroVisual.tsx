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
    <div className="relative rounded-3xl bg-gradient-to-br from-green-900 via-green-800 to-green-950 p-5 sm:p-6 border border-green-500/30 shadow-2xl overflow-hidden text-white">
      {/* Subtle clinical grid background */}
      <div
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(250,204,21,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(250,204,21,0.25) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Top HUD */}
      <div className="relative z-10 flex items-center justify-between text-[11px] mb-3">
        <span className="px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 font-mono text-yellow-300 font-semibold">
          NUSA ANATOMY SCANNER
        </span>
        <span className="flex items-center gap-1.5 text-green-200 font-mono">
          <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
          Interactive Mode
        </span>
      </div>

      {/* Central Anatomical Vector Diagram (Servier/BioDigital inspired) */}
      <div className="relative h-64 flex items-center justify-center">
        {/* Animated vertical scan beam */}
        <motion.div
          animate={{ y: [-95, 95, -95] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-x-8 h-0.5 bg-gradient-to-r from-transparent via-yellow-400 to-transparent shadow-[0_0_14px_#facc15] z-20 pointer-events-none"
        />

        <svg viewBox="0 0 220 210" className="w-52 h-52 drop-shadow-[0_10px_24px_rgba(0,0,0,0.4)]">
          {/* Torso Silhouette */}
          <path
            d="M70,22 C85,14 135,14 150,22 L175,45 C185,55 186,85 180,115 L170,192 C168,200 158,204 148,204 L72,204 C62,204 52,200 50,192 L40,115 C34,85 35,55 45,45 Z"
            fill="rgba(255,255,255,0.06)"
            stroke="rgba(134,239,172,0.45)"
            strokeWidth="1.5"
          />
          {/* Trachea */}
          <path d="M110,18 L110,64 M110,64 L88,82 M110,64 L132,82" stroke="#fde047" strokeWidth="3" strokeLinecap="round" fill="none" />
          {/* Left Lung */}
          <path
            d="M104,58 C88,52 60,72 58,112 C56,142 74,152 96,146 C103,144 105,134 104,116 Z"
            fill={activeSpot === "lungs" ? "rgba(250,204,21,0.32)" : "rgba(74,222,128,0.22)"}
            stroke={activeSpot === "lungs" ? "#facc15" : "#4ade80"}
            strokeWidth="2"
          />
          {/* Right Lung */}
          <path
            d="M116,58 C132,52 160,72 162,112 C164,142 146,152 124,146 C117,144 115,134 116,116 Z"
            fill={activeSpot === "lungs" ? "rgba(250,204,21,0.32)" : "rgba(74,222,128,0.22)"}
            stroke={activeSpot === "lungs" ? "#facc15" : "#4ade80"}
            strokeWidth="2"
          />
          {/* Heart */}
          <path
            d="M114,96 C110,88 96,90 98,104 C100,114 114,124 118,124 C122,124 134,112 132,100 C130,90 118,88 114,96 Z"
            fill={activeSpot === "heart" ? "rgba(250,204,21,0.55)" : "rgba(248,113,113,0.45)"}
            stroke={activeSpot === "heart" ? "#facc15" : "#fca5a5"}
            strokeWidth="1.8"
          />
          {/* Metabolic Zone */}
          <ellipse
            cx="110"
            cy="168"
            rx="34"
            ry="14"
            fill={activeSpot === "metabolic" ? "rgba(250,204,21,0.35)" : "rgba(74,222,128,0.16)"}
            stroke={activeSpot === "metabolic" ? "#facc15" : "#86efac"}
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
        </svg>

        {/* Interactive Hotspot Buttons */}
        <button
          type="button"
          onClick={() => setActiveSpot("lungs")}
          className={`absolute top-8 left-3 sm:left-6 px-2.5 py-1.5 rounded-xl backdrop-blur-md text-[11px] font-bold flex items-center gap-1.5 transition-all border ${
            activeSpot === "lungs"
              ? "bg-yellow-400 text-green-950 border-white shadow-lg scale-105"
              : "bg-white/10 text-white border-white/20 hover:bg-white/20"
          }`}
        >
          <Stethoscope className="w-3.5 h-3.5" />
          <span>Paru (TBC)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSpot("heart")}
          className={`absolute top-24 right-2 sm:right-5 px-2.5 py-1.5 rounded-xl backdrop-blur-md text-[11px] font-bold flex items-center gap-1.5 transition-all border ${
            activeSpot === "heart"
              ? "bg-yellow-400 text-green-950 border-white shadow-lg scale-105"
              : "bg-white/10 text-white border-white/20 hover:bg-white/20"
          }`}
        >
          <HeartPulse className="w-3.5 h-3.5" />
          <span>Hipertensi</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSpot("metabolic")}
          className={`absolute bottom-4 left-4 sm:left-8 px-2.5 py-1.5 rounded-xl backdrop-blur-md text-[11px] font-bold flex items-center gap-1.5 transition-all border ${
            activeSpot === "metabolic"
              ? "bg-yellow-400 text-green-950 border-white shadow-lg scale-105"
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
          <span className="font-bold text-yellow-300">{current.title}</span>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-green-950/70 text-green-200 border border-green-500/30">
            {current.badge}
          </span>
        </div>
        <p className="text-green-50/90 text-[11px] leading-relaxed">{current.detail}</p>
      </motion.div>
    </div>
  );
}
