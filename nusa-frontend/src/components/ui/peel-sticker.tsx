"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";

export function PeelSticker({
  src,
  alt,
  className = "",
  imgClassName = "",
  backLabel = "NUSA",
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  backLabel?: string;
}) {
  const [peeled, setPeeled] = useState(false);

  return (
    <motion.div
      onHoverStart={() => setPeeled(true)}
      onHoverEnd={() => setPeeled(false)}
      onTap={() => setPeeled((p) => !p)}
      whileHover={{ y: -3, rotate: -1.5, scale: 1.03 }}
      transition={{ type: "spring", stiffness: 320, damping: 20 }}
      className={`relative select-none cursor-pointer rounded-2xl bg-white p-1 shadow-[0_10px_24px_-10px_rgba(23,23,23,0.32)] ring-1 ring-[#b8bcb3]/60 overflow-hidden ${className}`}
      title="Arahkan kursor / klik untuk kelopek stiker"
    >
      {/* Revealed adhesive backing underneath top-right corner */}
      <div
        className="absolute top-0 right-0 w-10 h-10 bg-gradient-to-bl from-[#e03153] to-[#9f1d38] flex items-start justify-end p-1.5 z-0"
        aria-hidden="true"
      >
        <span className="text-[7px] font-black tracking-wider text-white/95 uppercase rotate-45 origin-center translate-x-1 -translate-y-0.5">
          {backLabel}
        </span>
      </div>

      {/* Main Sticker Face with animated top-right peel clip */}
      <motion.div
        animate={{
          clipPath: peeled
            ? "polygon(0 0, calc(100% - 26px) 0, 100% 26px, 100% 100%, 0 100%)"
            : "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)",
        }}
        transition={{ type: "spring", stiffness: 340, damping: 24 }}
        className="relative z-10 w-full h-full rounded-xl overflow-hidden bg-[#f5f6f7]"
      >
        <img
          src={src}
          alt={alt}
          className={`w-full h-full object-cover ${imgClassName}`}
        />
      </motion.div>

      {/* Curled Peel Flap (Paper/Vinyl back curl) */}
      <motion.div
        aria-hidden="true"
        animate={{
          width: peeled ? 26 : 10,
          height: peeled ? 26 : 10,
        }}
        transition={{ type: "spring", stiffness: 340, damping: 24 }}
        className="pointer-events-none absolute top-0 right-0 z-20 rounded-bl-md shadow-[-3px_3px_8px_rgba(0,0,0,0.28)]"
        style={{
          background:
            "linear-gradient(225deg, transparent 48%, #ffffff 50%, #e7e9eb 85%, #cbd0d4 100%)",
        }}
      />
    </motion.div>
  );
}
