"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw, Wrench, Home } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("NUSA Sehati runtime error:", error);
  }, [error]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full p-7 rounded-3xl backdrop-blur-2xl bg-white/85 dark:bg-zinc-900/85 border border-white/80 dark:border-zinc-800 shadow-[0_24px_60px_-15px_rgba(23,23,23,0.18)] text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-[#171717] text-white flex items-center justify-center mx-auto shadow-md">
          <Wrench className="w-6 h-6 text-[#e03153]" />
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
            Gangguan Sementara / Patch Sistem
          </p>
          <h1 className="text-xl font-extrabold text-[#171717] dark:text-white">
            Halaman Sedang Pemeliharaan
          </h1>
          <p className="text-xs text-[#7a868c] dark:text-zinc-400 leading-relaxed">
            Terjadi gangguan teknis atau pembaruan aplikasi sedang berlangsung. Silakan muat ulang halaman ini.
          </p>
          {error?.digest && (
            <p className="text-[10px] font-mono text-[#7a868c] pt-1">
              Kode Ref: {error.digest}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#171717] hover:bg-[#2a2c30] text-white text-xs font-bold transition-all active:scale-95"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#e03153]" />
            <span>Muat Ulang</span>
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#e7e9eb] hover:bg-[#dfe2e5] text-[#171717] text-xs font-bold transition-all"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Ke Beranda</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
