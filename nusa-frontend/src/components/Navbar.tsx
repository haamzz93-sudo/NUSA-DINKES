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
    <header className="sticky top-0 z-[2000] w-full liquid-glass border-b border-green-700/20 dark:border-green-500/25">
      <div className="h-1 w-full bg-gradient-to-r from-green-700 via-yellow-400 to-green-600" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-green-700 to-green-600 flex items-center justify-center text-yellow-300 shadow-sm border border-yellow-400/50">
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
              <p className="text-[10px] text-slate-600 dark:text-slate-300 font-medium leading-none mt-0.5">
                Kabupaten Madiun • Puskesmas Jiwan
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {user ? (
              <>
                {STAFF_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`whitespace-nowrap flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? "bg-green-700 text-white border-b-2 border-yellow-400"
                          : "text-slate-700 dark:text-slate-300 hover:text-green-800 dark:hover:text-green-300 hover:bg-green-50 dark:hover:bg-green-950/40"
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 ${isActive ? "text-yellow-300" : ""}`} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    className={`whitespace-nowrap flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      pathname === "/admin"
                        ? "bg-yellow-400 text-green-950 font-bold"
                        : "text-amber-800 dark:text-yellow-300 hover:bg-yellow-50 dark:hover:bg-yellow-950/30"
                    }`}
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Admin .env</span>
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link
                  href="/"
                  className={`whitespace-nowrap flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    pathname === "/"
                      ? "bg-green-700 text-white border-b-2 border-yellow-400"
                      : "text-slate-700 dark:text-slate-300 hover:bg-green-50"
                  }`}
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>Beranda Pasien</span>
                </Link>
                <a
                  href="#cek-tbc"
                  className="whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-green-50 dark:hover:bg-green-950/40"
                >
                  Cek Mandiri TBC
                </a>
                <a
                  href="#jadwal"
                  className="whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-green-50 dark:hover:bg-green-950/40"
                >
                  Jadwal CKG
                </a>
                <a
                  href="#peta"
                  className="whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-green-50 dark:hover:bg-green-950/40"
                >
                  Peta Kesehatan
                </a>
              </>
            )}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {user ? (
              <div className="hidden sm:flex items-center gap-2">
                <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 text-xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-green-700 dark:text-green-400" />
                  <div className="text-left">
                    <p className="font-semibold text-slate-800 dark:text-slate-100 leading-none">{user.name}</p>
                    <p className="text-[10px] text-green-700 dark:text-yellow-400 uppercase font-bold leading-none mt-0.5">
                      {user.role === "admin" ? "Admin Dinkes" : user.faskes}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  title="Keluar"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-700 hover:bg-green-800 text-white font-semibold text-xs transition-colors shadow-sm border-b-2 border-yellow-400"
              >
                <LogIn className="w-3.5 h-3.5 text-yellow-300" />
                <span>Login Petugas / Admin</span>
              </Link>
            )}

            <ThemeToggle />

            <button
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-xl liquid-glass text-slate-700 dark:text-slate-200"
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
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold ${
                      isActive ? "bg-green-700 text-white" : "text-slate-700 dark:text-slate-300"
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
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-amber-800 dark:text-yellow-300 bg-yellow-50 dark:bg-yellow-950/30"
                >
                  <Settings className="w-4 h-4" />
                  <span>Admin .env &amp; Pegawai</span>
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-600"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar ({user.name})</span>
              </button>
            </>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-green-700 text-white"
            >
              <LogIn className="w-4 h-4 text-yellow-300" />
              <span>Login Petugas / Admin</span>
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
