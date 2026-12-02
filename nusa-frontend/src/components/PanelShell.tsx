"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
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
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/lib/auth";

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
    { href: "/dashboard", label: "Dashboard", icon: Activity, roles: ["admin", "nakes", "kemenkes"] },
    { href: "/kemenkes", label: "Panel Kemenkes (Monev)", icon: Building2, roles: ["admin", "kemenkes"] },
    { href: "/ocr", label: "Pendaftaran KTP (OCR)", icon: Scan, roles: ["admin", "nakes"] },
    { href: "/tbc", label: "TBC Scan Toraks", icon: Stethoscope, roles: ["admin", "nakes", "kemenkes"] },
    { href: "/gis", label: "Peta GIS Kab. Madiun", icon: MapPin, roles: ["admin", "nakes", "kemenkes"] },
    { href: "/tatalaksana", label: "Data Tatalaksana", icon: FileText, roles: ["admin", "nakes", "kemenkes"] },
    { href: "/satusehat", label: "SATUSEHAT FHIR", icon: Database, roles: ["admin", "nakes", "kemenkes"] },
    { href: "/admin", label: "Pengaturan .env & User", icon: Settings, roles: ["admin"] },
  ].filter((item) => !user || item.roles.includes(user.role));

  const currentLabel = navItems.find((n) => n.href === pathname)?.label || "Control Panel";
  const roleBadge =
    user?.role === "admin"
      ? "Admin Dinkes"
      : user?.role === "kemenkes"
      ? "Kemenkes RI"
      : "Petugas Nakes";

  return (
    <div className="min-h-screen flex bg-[#f4f8fc] dark:bg-[#08101c]">
      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-950/50 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Fixed / Sticky Height-Locked Sidebar (Never stretches on scroll) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 lg:sticky lg:top-0 lg:h-screen bg-slate-900 text-slate-200 flex flex-col transition-all duration-200 shrink-0 overflow-hidden ${
          mobileOpen ? "translate-x-0 w-64" : "-translate-x-full lg:translate-x-0"
        } ${desktopCollapsed ? "lg:w-0 lg:border-none" : "lg:w-64"}`}
      >
        {/* Top Brand Box */}
        <div className="h-14 px-4 bg-sky-700 flex items-center justify-between text-white shrink-0">
          <Link href="/dashboard" className="font-bold text-base tracking-tight flex items-center gap-2 whitespace-nowrap">
            <Activity className="w-5 h-5 text-sky-200 shrink-0" />
            <span>NUSA Sehati</span>
          </Link>
          <button onClick={() => setMobileOpen(false)} className="lg:hidden p-1 text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Online Card */}
        <div className="p-4 border-b border-slate-800 flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-sky-400 shrink-0">
            <UserCircle2 className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{user?.name || "Memuat..."}</p>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              <span className="text-[11px] text-slate-400 truncate">Online • {roleBadge}</span>
            </div>
          </div>
        </div>

        {/* Navigation Header */}
        <div className="px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-950/40 shrink-0">
          Main Navigation
        </div>

        {/* Scrollable Menu Items */}
        <nav className="flex-1 py-2 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-4 py-2.5 text-xs font-medium transition-colors border-l-4 whitespace-nowrap ${
                  isActive
                    ? "bg-slate-800 text-white border-sky-500 font-semibold"
                    : "text-slate-300 border-transparent hover:bg-slate-800/60 hover:text-white"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-sky-400" : "text-slate-400"}`} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}

          <Link
            href="/"
            className="flex items-center gap-3 px-4 py-2.5 text-xs font-medium text-slate-400 hover:bg-slate-800/60 hover:text-white border-l-4 border-transparent whitespace-nowrap"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>Landing Page Publik</span>
          </Link>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-medium text-rose-400 hover:bg-rose-950/30 border-l-4 border-transparent whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Clinical Blue Header */}
        <header className="sticky top-0 z-30 h-14 bg-sky-600 text-white px-4 sm:px-6 flex items-center justify-between shadow-sm shrink-0">
          <div className="flex items-center gap-3">
            {/* Mobile drawer button */}
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-sky-700"
              aria-label="Buka Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            {/* Desktop collapse toggle */}
            <button
              onClick={() => setDesktopCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex p-1.5 rounded-lg hover:bg-sky-700 transition-colors"
              title={desktopCollapsed ? "Tampilkan Sidebar" : "Sembunyikan Sidebar"}
              aria-label="Toggle Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-sky-100">
              <span>Home</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="font-semibold text-white">{currentLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden md:inline-block text-xs font-medium text-sky-100">
              {user?.name} ({roleBadge})
            </span>
            <ThemeToggle />
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-xs font-bold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">LOGOUT</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 overflow-x-hidden">{children}</main>

        <footer className="border-t border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 bg-white/70 dark:bg-slate-900/50">
          <span>Copyright © 2026 NUSA Sehati • Dinas Kesehatan Kab. Madiun &amp; Kemenkes RI</span>
          <span className="font-mono">Version 2.0 • IHS: 1000122846</span>
        </footer>
      </div>
    </div>
  );
}
