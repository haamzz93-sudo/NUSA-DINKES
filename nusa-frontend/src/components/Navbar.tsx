"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  MapPin,
  Scan,
  FileText,
  Database,
  ShieldCheck,
  Menu,
  X,
  Stethoscope,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const NAV_ITEMS = [
  { href: "/", label: "Alur CKG & Monev", icon: Activity },
  { href: "/ocr", label: "Pendaftaran KTP", icon: Scan },
  { href: "/tbc", label: "TBC Scan Toraks", icon: Stethoscope },
  { href: "/gis", label: "Peta GIS Madiun", icon: MapPin },
  { href: "/tatalaksana", label: "Tatalaksana", icon: FileText },
  { href: "/satusehat", label: "SATUSEHAT", icon: Database },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full liquid-glass border-b-2 border-green-700/20 dark:border-green-500/25">
      <div className="h-1 w-full bg-gradient-to-r from-green-700 via-yellow-400 to-green-600" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-green-700 to-green-600 flex items-center justify-center text-yellow-300 shadow-md shadow-green-700/20 group-hover:scale-105 transition-transform border border-yellow-400/50">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sm sm:text-base tracking-tight text-slate-900 dark:text-white">
                    NUSA <span className="text-green-700 dark:text-green-400">Sehati</span>
                  </span>
                  <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-yellow-400 text-green-950">
                    Dinkes
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[10px] sm:text-[11px] text-slate-700 dark:text-slate-300 font-medium">
                  <span>Kab. Madiun • Jiwan</span>
                  <span className="text-slate-400 hidden sm:inline">•</span>
                  <span className="font-mono text-[10px] text-green-700 dark:text-green-400 hidden sm:inline">
                    IHS: 1000122846
                  </span>
                </div>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-green-700 text-white shadow-sm shadow-green-700/25 border-b-2 border-yellow-400 dark:bg-green-600"
                      : "text-slate-700 dark:text-slate-300 hover:text-green-800 dark:hover:text-green-300 hover:bg-green-50 dark:hover:bg-green-950/40"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? "text-yellow-300" : ""}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* User info & Theme Toggle */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 text-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-green-700 dark:text-green-400" />
              <div className="text-left">
                <p className="font-semibold text-slate-800 dark:text-slate-100 leading-none">Novi Rosiana Dewi</p>
                <p className="text-[10px] text-green-700 dark:text-green-400 leading-none mt-0.5">Puskesmas Jiwan</p>
              </div>
            </div>
            <ThemeToggle />
            <button
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-xl liquid-glass text-slate-700 dark:text-slate-200 hover:text-green-700 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-green-200 dark:border-green-900 px-4 py-3 space-y-1 bg-white dark:bg-[#0c1f15]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? "bg-green-700 text-white border-l-4 border-yellow-400"
                    : "text-slate-700 dark:text-slate-300 hover:bg-green-50 dark:hover:bg-green-950/40"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
