"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Navbar } from "./Navbar";
import { PanelShell } from "./PanelShell";

const PUBLIC_ROUTES = ["/", "/login"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPublic = PUBLIC_ROUTES.includes(pathname);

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
                src="/nusa-logo.jpg"
                alt="Logo NUSA Sehati"
                className="w-9 h-9 rounded-xl object-cover bg-white shadow-sm"
              />
              <div>
                <p className="font-bold text-sm tracking-tight">
                  NUSA Sehati • Dinas Kesehatan Kab. Madiun
                </p>
                <p className="text-xs text-sky-200">
                  Puskesmas Jiwan • Terintegrasi SATUSEHAT Kemenkes RI (IHS: 1000122846)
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
              <Link href="/#jadwal-ckg" className="hover:text-white transition-colors">
                Jadwal CKG
              </Link>
              <Link href="/#peta-kesehatan" className="hover:text-white transition-colors">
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
