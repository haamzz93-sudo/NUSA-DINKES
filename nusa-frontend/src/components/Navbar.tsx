"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
  LogIn,
  LogOut,
  Settings,
  Home,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/lib/auth";

const STAFF_NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: Activity },
  { href: "/ocr", label: "Daftar KTP", icon: Scan },
  { href: "/tbc", label: "TBC Toraks", icon: Stethoscope },
  { href: "/gis", label: "Peta GIS", icon: MapPin },
  { href: "/tatalaksana", label: "Tatalaksana", icon: FileText },
  { href: "/satusehat", label: "SATUSEHAT", icon: Database },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push("/");
  };

  return (
    <div className="sticky top-3 z-[2000] w-full px-3 sm:px-6 pointer-events-none">
      {/* Dynamic Island Floating Pill Header */}
      <motion.header
        initial={{ y: -14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className="pointer-events-auto max-w-6xl mx-auto rounded-full liquid-glass px-3 sm:px-5 py-2 shadow-[0_12px_36px_-10px_rgba(2,132,199,0.18)] border border-sky-200/70 dark:border-sky-500/20"
      >
        <div className="flex items-center justify-between gap-3">
          {/* Brand Pill */}
          <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-2.5 group shrink-0 pl-1">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-600 to-blue-700 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
              <Activity className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-white">
                  NUSA <span className="text-sky-600 dark:text-sky-400">Sehati</span>
                </span>
                <span className="hidden sm:inline-block text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                  Dinkes
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 hidden md:block">
                Kab. Madiun • Jiwan
              </p>
            </div>
          </Link>

          {/* Center Dynamic Navigation Pills */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-100/70 dark:bg-slate-800/50 p-1 rounded-full border border-slate-200/60 dark:border-slate-700/50">
            {user ? (
              <>
                {STAFF_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`relative whitespace-nowrap flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                        isActive
                          ? "text-white"
                          : "text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="dynamic-island-pill"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                          className="absolute inset-0 rounded-full bg-sky-600 shadow-sm -z-10"
                        />
                      )}
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    className={`relative whitespace-nowrap flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      pathname === "/admin"
                        ? "text-white"
                        : "text-amber-700 dark:text-amber-300 hover:text-amber-800"
                    }`}
                  >
                    {pathname === "/admin" && (
                      <motion.span
                        layoutId="dynamic-island-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-amber-500 shadow-sm -z-10"
                      />
                    )}
                    <Settings className="w-3.5 h-3.5" />
                    <span>Admin .env</span>
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link
                  href="/"
                  className={`relative whitespace-nowrap flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    pathname === "/" ? "text-white" : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {pathname === "/" && (
                    <motion.span
                      layoutId="dynamic-island-public"
                      className="absolute inset-0 rounded-full bg-sky-600 shadow-sm -z-10"
                    />
                  )}
                  <Home className="w-3.5 h-3.5" />
                  <span>Beranda</span>
                </Link>
                <a
                  href="#cek-tbc"
                  className="whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300 transition-colors"
                >
                  Cek Mandiri TBC
                </a>
                <a
                  href="#jadwal"
                  className="whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300 transition-colors"
                >
                  Jadwal CKG
                </a>
                <a
                  href="#peta"
                  className="whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300 transition-colors"
                >
                  Peta Kesehatan
                </a>
              </>
            )}
          </nav>

          {/* Right Action Capsule */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {user ? (
              <div className="hidden sm:flex items-center gap-1.5">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 dark:bg-sky-950/60 border border-sky-200/80 dark:border-sky-800 text-[11px]">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span className="font-semibold text-slate-800 dark:text-slate-100 max-w-[110px] truncate">
                    {user.name.split(",")[0]}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors"
                  title="Keluar"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs transition-colors shadow-sm"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login Petugas</span>
              </Link>
            )}

            <ThemeToggle />

            <button
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </motion.header>

      {/* Expandable Dynamic Island Mobile Sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto lg:hidden max-w-md mx-auto mt-2 rounded-3xl liquid-glass p-3 space-y-1 shadow-2xl"
          >
            {user ? (
              <>
                {STAFF_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold ${
                        isActive ? "bg-sky-600 text-white" : "text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Admin .env &amp; Pegawai</span>
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-rose-600"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar ({user.name})</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold bg-sky-600 text-white"
              >
                <LogIn className="w-4 h-4" />
                <span>Login Petugas / Admin</span>
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
