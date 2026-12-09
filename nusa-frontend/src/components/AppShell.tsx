"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Navbar } from "./Navbar";
import { PanelShell } from "./PanelShell";
import { fetchApi } from "@/lib/api";
import { DEFAULT_LANDING_SETTINGS, LandingSettings, resolveLandingMediaUrl } from "@/lib/landing";

const PUBLIC_ROUTES = ["/", "/login"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPublic = PUBLIC_ROUTES.includes(pathname);
  const [cms, setCms] = useState<LandingSettings>(DEFAULT_LANDING_SETTINGS);

  useEffect(() => {
    if (!isPublic) return;
    fetchApi<{ settings?: Partial<LandingSettings> }>("/landing/settings").then((res) => {
      if (res?.settings) {
        setCms((prev) => ({ ...prev, ...res.settings }));
      }
    });
  }, [isPublic]);

  if (isPublic) {
    return (
      <div className="flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-1">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </main>
        <footer className="border-t border-sky-300/40 dark:border-sky-800/60 bg-gradient-to-r from-sky-800 via-sky-900 to-blue-950 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src={resolveLandingMediaUrl(cms.logo_url, "/nusa-logo.jpg")}
                alt={`Logo ${cms.brand_name}`}
                className="w-9 h-9 rounded-xl object-cover bg-white shadow-sm"
              />
              <div>
                <p className="font-bold text-sm tracking-tight">
                  {cms.footer_title}
                </p>
                <p className="text-xs text-sky-200">
                  {cms.footer_subtitle}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-sky-100">
              <Link href="/" className="hover:text-white transition-colors">
                Beranda
              </Link>
              <Link href="/#cek-tbc" className="hover:text-white transition-colors">
                Cek Mandiri TBC
              </Link>
              <Link href="/#jadwal" className="hover:text-white transition-colors">
                Jadwal CKG
              </Link>
              <Link href="/#peta" className="hover:text-white transition-colors">
                Peta Kesehatan
              </Link>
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

  return <PanelShell>{children}</PanelShell>;
}
