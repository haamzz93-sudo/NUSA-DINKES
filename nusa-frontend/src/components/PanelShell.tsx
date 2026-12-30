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
  Stethoscope,
  Settings,
  LogOut,
  Menu,
  X,
  Building2,
  Home,
  ChevronRight,
  UserCircle2,
  Bot,
  ShieldCheck,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { Navbar } from "./Navbar";
import { useAuth } from "@/lib/auth";

function NusaWatermarkBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden flex flex-col items-center justify-center"
    >
      <span
        className="whitespace-nowrap font-black uppercase tracking-[-0.05em] leading-[0.82] text-[14.5vw] text-transparent bg-clip-text [-webkit-background-clip:text] [background-image:linear-gradient(180deg,rgba(23,23,23,0.068)_0%,rgba(23,23,23,0.015)_72%,transparent_100%)] [-webkit-text-stroke:1px_rgba(23,23,23,0.048)] dark:[background-image:linear-gradient(180deg,rgba(255,255,255,0.065)_0%,rgba(255,255,255,0.012)_72%,transparent_100%)] dark:[-webkit-text-stroke:1px_rgba(255,255,255,0.045)]"
      >
        NUSA SEHATI
      </span>
    </div>
  );
}

export function PanelShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: Activity, roles: ["admin", "nakes", "kemenkes", "dokter_paru"] },
    { href: "/kemenkes", label: "Panel Kemenkes (Monev)", icon: Building2, roles: ["admin", "kemenkes"] },
    { href: "/ocr", label: "Pendaftaran KTP (OCR)", icon: Scan, roles: ["admin", "nakes"] },
    { href: "/tbc", label: "TBC Scan Toraks", icon: Stethoscope, roles: ["admin", "nakes", "kemenkes", "dokter_paru"] },
    { href: "/medgemma", label: "MedGemma & Prompt TBC", icon: Bot, roles: ["admin", "nakes", "kemenkes", "dokter_paru"] },
    { href: "/gis", label: "Peta GIS Kab. Madiun", icon: MapPin, roles: ["admin", "nakes", "kemenkes", "dokter_paru"] },
    { href: "/tatalaksana", label: "Data Tatalaksana & Agregat", icon: FileText, roles: ["admin", "nakes", "kemenkes"] },
    { href: "/satusehat", label: "SATUSEHAT FHIR", icon: Database, roles: ["admin", "nakes", "kemenkes"] },
    { href: "/profile", label: "Profil & Ganti Sandi", icon: ShieldCheck, roles: ["admin", "nakes", "kemenkes", "dokter_paru"] },
    { href: "/admin#users", label: "Kelola Akun & Role", icon: UserCircle2, roles: ["admin"] },
    { href: "/admin", label: "Pengaturan .env & CMS", icon: Settings, roles: ["admin"] },
  ].filter((item) => !user || item.roles.includes(user.role));

  const currentLabel = navItems.find((n) => n.href === pathname)?.label || "Control Panel";
  const roleBadge =
    user?.role === "admin"
      ? "Admin Dinkes"
      : user?.role === "kemenkes"
      ? "Kemenkes RI"
      : user?.role === "dokter_paru"
      ? "Dokter Spesialis Paru"
      : "Petugas Nakes";

  const isAdminSidebar = user?.role === "admin" || pathname.startsWith("/admin");

  if (!isAdminSidebar) {
    return (
      <div className="relative min-h-screen flex flex-col bg-[#f5f6f7] dark:bg-[#09090b] text-[#171717] dark:text-[#e7e9eb]">
        {/* Architectural grid backdrop matching TBcheck-inspired clean layout */}
        <div
          className="fixed inset-0 z-0 pointer-events-none opacity-45 dark:hidden"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(122,134,140,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(122,134,140,0.12) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        <div
          className="fixed inset-0 z-0 hidden dark:block bg-cover bg-center bg-no-repeat opacity-75 pointer-events-none"
          style={{ backgroundImage: "url('/nusa-bg-dark.jpg')" }}
        />
        <NusaWatermarkBackdrop />
        <Navbar />
        <main className="relative z-10 flex-1 pt-20 overflow-x-hidden">
          {children}
        </main>
        <footer className="relative z-10 border-t border-[#e7e9eb] dark:border-zinc-800 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#7a868c] dark:text-zinc-400 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md">
          <span>Copyright © 2026 NUSA Sehati • Dinas Kesehatan Kab. Madiun &amp; Kemenkes RI</span>
          <span className="font-mono">Version 2.0 • IHS: 1000122846</span>
        </footer>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex bg-[#e7e9eb]/45 dark:bg-[#09090b]">
      <div
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-75 dark:hidden pointer-events-none"
        style={{ backgroundImage: "url('/nusa-panel-bg.jpg')" }}
      />
      <div
        className="fixed inset-0 z-0 hidden dark:block bg-cover bg-center bg-no-repeat opacity-75 pointer-events-none"
        style={{ backgroundImage: "url('/nusa-bg-dark.jpg')" }}
      />
      <NusaWatermarkBackdrop />
      {/* Animated Mobile Sidebar Backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-40 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Fixed / Sticky Height-Locked Sidebar (Never stretches on scroll) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 lg:sticky lg:top-0 lg:h-screen bg-[#171717] text-white shadow-xl border-r border-[#7a868c]/25 flex flex-col transition-[width,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] shrink-0 overflow-hidden ${
          mobileOpen ? "translate-x-0 w-64" : "-translate-x-full lg:translate-x-0"
        } ${desktopCollapsed ? "lg:w-0 lg:border-none" : "lg:w-64"}`}
      >
        {/* Top Brand Box */}
        <div className="h-14 px-4 bg-[#121214] border-b border-white/10 flex items-center justify-between text-white shrink-0">
          <Link
            href="/dashboard"
            className="font-bold text-base tracking-tight flex items-center gap-2 whitespace-nowrap group"
          >
            <img
              src="/nusa-logo.jpg"
              alt="Logo NUSA Sehati"
              className="w-7 h-7 rounded-lg object-cover bg-white shrink-0 group-hover:scale-105 transition-transform"
            />
            <span>NUSA Sehati</span>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-full text-white hover:bg-[#e03153] active:scale-95 transition-all"
            aria-label="Tutup Sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Online Card */}
        <div className="p-4 border-b border-white/15 flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-full bg-white/15 border border-white/25 flex items-center justify-center text-white shrink-0">
            <UserCircle2 className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{user?.name || "Memuat..."}</p>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="w-2 h-2 rounded-full bg-[#e03153] animate-pulse shrink-0" />
              <span className="text-[11px] text-[#e7e9eb]/80 truncate">Online • {roleBadge}</span>
            </div>
          </div>
        </div>

        {/* Navigation Header */}
        <div className="px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#8f8f87] bg-black/25 shrink-0">
          Main Navigation
        </div>

        {/* Scrollable Menu Items */}
        <nav className="flex-1 py-2 px-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap active:scale-[0.98] ${
                  isActive
                    ? "text-[#171717] font-bold"
                    : "text-[#e7e9eb]/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-white shadow-sm z-0"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[#e03153]" : "text-[#7a868c]"}`} />
                  <span className="truncate">{item.label}</span>
                </span>
              </Link>
            );
          })}

          <div className="pt-2 mt-2 border-t border-white/15 space-y-1">
            <Link
              href="/"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-[#e7e9eb] hover:bg-white/15 hover:text-white active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>Landing Page Publik</span>
            </Link>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Logout</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Sticky Top Medical Express Header */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-[#121214]/95 backdrop-blur-md text-[#171717] dark:text-[#e7e9eb] border-b border-[#b8bcb3]/60 dark:border-zinc-800 px-4 sm:px-6 flex items-center justify-between shadow-xs shrink-0">
          <div className="flex items-center gap-3">
            {/* Mobile drawer button */}
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-full hover:bg-[#e7e9eb] dark:hover:bg-zinc-800 active:scale-95 transition-all"
              aria-label="Buka Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            {/* Desktop collapse toggle */}
            <button
              onClick={() => setDesktopCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex p-2 rounded-full hover:bg-[#e7e9eb] dark:hover:bg-zinc-800 active:scale-95 transition-all"
              title={desktopCollapsed ? "Tampilkan Sidebar" : "Sembunyikan Sidebar"}
              aria-label="Toggle Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#7a868c]">
              <span>Home</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="font-semibold text-[#171717] dark:text-white">{currentLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden md:inline-block text-xs font-medium text-[#7a868c]">
              {user?.name} ({roleBadge})
            </span>
            <ThemeToggle />
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#e03153] hover:bg-[#c82646] text-white active:scale-95 text-xs font-semibold transition-all shadow-xs"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">LOGOUT</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 overflow-x-hidden">
          {children}
        </main>

        <footer className="border-t border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 bg-white/70 dark:bg-slate-900/50">
          <span>Copyright © 2026 NUSA Sehati • Dinas Kesehatan Kab. Madiun &amp; Kemenkes RI</span>
          <span className="font-mono">Version 2.0 • IHS: 1000122846</span>
        </footer>
      </div>
    </div>
  );
}
