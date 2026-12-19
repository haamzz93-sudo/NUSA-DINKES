"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw, Wrench, ShieldCheck } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

export function SplashAndMaintenance() {
  const [showSplash, setShowSplash] = useState(true);
  const [maintenanceInfo, setMaintenanceInfo] = useState<{
    active: boolean;
    reason: string;
  }>({ active: false, reason: "" });
  const [retrying, setRetrying] = useState(false);

  const checkHealth = useCallback(async () => {
    setRetrying(true);
    try {
      const ctrl = new AbortController();
      const timeout = setTimeout(() => ctrl.abort(), 4500);
      const res = await fetch(`${API_BASE}/landing/settings`, {
        signal: ctrl.signal,
        cache: "no-store",
      });
      clearTimeout(timeout);

      if (res.status === 503) {
        setMaintenanceInfo({
          active: true,
          reason: "Server backend sedang dalam pemeliharaan atau pembaruan patch (HTTP 503).",
        });
      } else if (res.ok) {
        const json = await res.json().catch(() => null);
        if (json?.settings?.maintenance_mode) {
          setMaintenanceInfo({
            active: true,
            reason:
              json.settings.maintenance_message ||
              "Sistem NUSA Sehati sedang menjalani pembaruan terjadwal. Silakan coba beberapa saat lagi.",
          });
        } else {
          setMaintenanceInfo({ active: false, reason: "" });
        }
      }
    } catch {
      // Backend unreachable only triggers maintenance banner if explicitly offline/503
    } finally {
      setRetrying(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 1250);
    checkHealth();
    return () => clearTimeout(t);
  }, [checkHealth]);

  return (
    <>
      {/* Sleek Short Intro Splash on Refresh / Initial Load */}
      <AnimatePresence>
        {showSplash && (
          <motion.div
            key="nusa-splash"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, y: -18, scale: 1.015 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => setShowSplash(false)}
            role="presentation"
            className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#f5f6f7] dark:bg-[#09090b] select-none cursor-pointer overflow-hidden"
          >
            {/* Subtle architectural grid */}
            <div
              className="absolute inset-0 pointer-events-none opacity-45 dark:opacity-20"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(122,134,140,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(122,134,140,0.12) 1px, transparent 1px)",
                backgroundSize: "40px 40px",
              }}
            />

            {/* Giant subtle watermark */}
            <motion.span
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none whitespace-nowrap font-black uppercase tracking-[-0.05em] text-[15vw] leading-none text-transparent bg-clip-text [-webkit-background-clip:text] [background-image:linear-gradient(180deg,rgba(23,23,23,0.065)_0%,transparent_78%)] dark:[background-image:linear-gradient(180deg,rgba(255,255,255,0.065)_0%,transparent_78%)] absolute"
            >
              NUSA SEHATI
            </motion.span>

            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex flex-col items-center gap-4 px-6 text-center"
            >
              <div className="relative flex items-center gap-3.5">
                <img
                  src="/nusa-logo.png"
                  alt="Logo NUSA Sehati"
                  className="w-16 h-16 object-contain dark:hidden [transform:perspective(260px)_rotateY(-14deg)_rotateX(6deg)_rotateZ(-5deg)] drop-shadow-[0_12px_20px_rgba(23,23,23,0.16)]"
                />
                <img
                  src="/nusa-logo-light.png"
                  alt="Logo NUSA Sehati"
                  className="w-16 h-16 object-contain hidden dark:block [transform:perspective(260px)_rotateY(-14deg)_rotateX(6deg)_rotateZ(-5deg)] drop-shadow-[0_12px_22px_rgba(0,0,0,0.5)]"
                />
                <div className="text-left -skew-x-3">
                  <span className="block text-2xl sm:text-3xl font-extrabold italic tracking-tight text-[#171717] dark:text-white">
                    NUSA Sehati
                  </span>
                  <span className="block text-xs font-semibold text-[#7a868c] dark:text-zinc-400">
                    Dinas Kesehatan Kab. Madiun
                  </span>
                </div>
              </div>

              {/* Minimal crimson ECG heartbeat pulse line */}
              <svg
                viewBox="0 0 240 28"
                className="w-56 h-7 overflow-visible"
                aria-hidden="true"
              >
                <motion.path
                  d="M0 15 H72 L82 15 L90 5 L100 24 L110 3 L120 20 L128 15 H240"
                  fill="none"
                  stroke="#e03153"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0.25 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>

              <p className="text-[11px] font-medium text-[#7a868c] dark:text-zinc-400 tracking-wide">
                Skrining TBC Mandiri • CKG • Peta GIS Kab. Madiun
              </p>
              <span className="text-[10px] text-[#7a868c]/70 dark:text-zinc-500">
                Ketuk di mana saja untuk melewati
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Maintenance / Patch Overlay (when backend returns 503 or maintenance_mode) */}
      <AnimatePresence>
        {!showSplash && maintenanceInfo.active && (
          <motion.div
            key="nusa-maintenance"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-[#f5f6f7]/95 dark:bg-[#09090b]/95 backdrop-blur-xl"
          >
            <div className="max-w-md w-full p-7 rounded-3xl backdrop-blur-2xl bg-white/85 dark:bg-zinc-900/85 border border-white/80 dark:border-zinc-800 shadow-[0_24px_60px_-15px_rgba(23,23,23,0.22)] text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-[#171717] text-white flex items-center justify-center mx-auto shadow-md">
                <Wrench className="w-6 h-6 text-[#e03153]" />
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
                  Pemeliharaan &amp; Patch Sistem
                </p>
                <h2 className="text-xl font-extrabold text-[#171717] dark:text-white">
                  NUSA Sehati Sedang Diperbarui
                </h2>
                <p className="text-xs text-[#7a868c] dark:text-zinc-400 leading-relaxed">
                  {maintenanceInfo.reason}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={checkHealth}
                  disabled={retrying}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#171717] hover:bg-[#2a2c30] text-white text-xs font-bold transition-all active:scale-95 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-[#e03153] ${retrying ? "animate-spin" : ""}`} />
                  <span>{retrying ? "Memeriksa Server..." : "Coba Hubungkan Kembali"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMaintenanceInfo({ active: false, reason: "" })}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#e7e9eb] hover:bg-[#dfe2e5] text-[#171717] text-xs font-semibold transition-all"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#7a868c]" />
                  <span>Tutup</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
