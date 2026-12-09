"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
  Calendar,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/lib/auth";
import { fetchApi } from "@/lib/api";
import { DEFAULT_LANDING_SETTINGS, LandingSettings, resolveLandingMediaUrl } from "@/lib/landing";

const STAFF_NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: Activity },
  { href: "/ocr", label: "Daftar KTP", icon: Scan },
  { href: "/tbc", label: "TBC Toraks", icon: Stethoscope },
  { href: "/gis", label: "Peta GIS", icon: MapPin },
  { href: "/tatalaksana", label: "Tatalaksana", icon: FileText },
  { href: "/satusehat", label: "SATUSEHAT", icon: Database },
];

const PUBLIC_NAV_ITEMS = [
  { id: "hero", href: "/", label: "Beranda", icon: Home },
  { id: "cek-tbc", href: "/#cek-tbc", label: "Cek Mandiri TBC", icon: Stethoscope },
  { id: "jadwal", href: "/#jadwal", label: "Jadwal CKG", icon: Calendar },
  { id: "peta", href: "/#peta", label: "Peta Kesehatan", icon: MapPin },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("hero");
  const [brand, setBrand] = useState({
    name: DEFAULT_LANDING_SETTINGS.brand_name,
    subtitle: DEFAULT_LANDING_SETTINGS.brand_subtitle,
    logoUrl: DEFAULT_LANDING_SETTINGS.logo_url,
  });

  useEffect(() => {
    fetchApi<{ settings?: Partial<LandingSettings> }>("/landing/settings").then((res) => {
      if (res?.settings) {
        setBrand({
          name: res.settings.brand_name || DEFAULT_LANDING_SETTINGS.brand_name,
          subtitle: res.settings.brand_subtitle || DEFAULT_LANDING_SETTINGS.brand_subtitle,
          logoUrl: resolveLandingMediaUrl(res.settings.logo_url, DEFAULT_LANDING_SETTINGS.logo_url),
        });
      }
    });
  }, []);

  useEffect(() => {
    if (pathname !== "/") {
      setActiveSection("");
      return;
    }

    const sectionIds = ["hero", "cek-tbc", "jadwal", "peta"];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) {
      setActiveSection("hero");
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0 && visible[0].target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: "-20% 0px -55% 0px",
        threshold: [0.1, 0.25, 0.5],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);

  const handlePublicNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    setMobileOpen(false);
    if (pathname === "/") {
      e.preventDefault();
      setActiveSection(id);
      window.history.replaceState(null, "", id === "hero" ? "/" : `/#${id}`);
      if (id === "hero") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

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
        className="pointer-events-auto max-w-6xl mx-auto rounded-full bg-gradient-to-r from-sky-700 via-sky-800 to-blue-800 text-white px-3 sm:px-5 py-2 shadow-[0_12px_36px_-10px_rgba(2,132,199,0.4)] border border-sky-400/30"
      >
        <div className="flex items-center justify-between gap-3">
          {/* Brand Pill */}
          <Link
            href={user ? "/dashboard" : "/"}
            className="flex items-center gap-2.5 group shrink-0 pl-1"
          >
            <img
              src={brand.logoUrl}
              alt={`Logo ${brand.name}`}
              className="w-8 h-8 rounded-full object-cover bg-white shadow-sm border border-sky-200/80 group-hover:scale-105 group-active:scale-95 transition-transform"
            />
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-tight text-white">
                  {brand.name}
                </span>
                <span className="hidden sm:inline-block text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-full bg-white/20 text-white">
                  Dinkes
                </span>
              </div>
              <p className="text-[10px] text-sky-100 hidden md:block">
                {brand.subtitle}
              </p>
            </div>
          </Link>

          {/* Center Dynamic Navigation Pills */}
          <nav className="relative hidden lg:flex items-center gap-1 bg-white/15 p-1 rounded-full border border-white/20">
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
                          ? "text-sky-800 font-bold"
                          : "text-sky-100 hover:text-white"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="dynamic-island-pill"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                          className="absolute inset-0 rounded-full bg-white shadow-sm z-0"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-1.5">
                        <Icon className="w-3.5 h-3.5" />
                        <span>{item.label}</span>
                      </span>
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
                        className="absolute inset-0 rounded-full bg-amber-500 shadow-sm z-0"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1.5">
                      <Settings className="w-3.5 h-3.5" />
                      <span>Admin .env</span>
                    </span>
                  </Link>
                )}
              </>
            ) : (
              <>
                {PUBLIC_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === "/" && activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={item.href}
                      onClick={(e) => handlePublicNavClick(e, item.id)}
                      className={`relative whitespace-nowrap flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                        isActive
                          ? "text-sky-800 font-bold"
                          : "text-sky-100 hover:text-white"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="dynamic-island-public"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                          className="absolute inset-0 rounded-full bg-white shadow-sm z-0"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-1.5">
                        <Icon className="w-3.5 h-3.5" />
                        <span>{item.label}</span>
                      </span>
                    </a>
                  );
                })}
              </>
            )}
          </nav>

          {/* Right Action Capsule */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {user ? (
              <div className="hidden sm:flex items-center gap-1.5">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-50 dark:bg-sky-950/60 border border-sky-200/80 dark:border-sky-800 text-[11px] hover:bg-sky-100 dark:hover:bg-sky-900/60 active:scale-95 transition-all"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span className="font-semibold text-slate-800 dark:text-slate-100 max-w-[160px] truncate whitespace-nowrap">
                    {user.role === "admin" ? "Admin Dinkes" : user.name.split(",")[0]}
                  </span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 active:scale-95 transition-all"
                  title="Keluar"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white hover:bg-sky-50 active:scale-95 text-sky-800 font-bold text-xs transition-all shadow-sm"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login Petugas</span>
              </Link>
            )}

            <ThemeToggle />

            <button
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition-all"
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
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="pointer-events-auto lg:hidden max-w-md mx-auto mt-2 rounded-3xl liquid-glass p-3 space-y-1 shadow-2xl border border-sky-200/70 dark:border-sky-500/20"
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
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all active:scale-[0.98] ${
                        isActive
                          ? "bg-sky-600 text-white shadow-sm"
                          : "text-slate-700 dark:text-slate-300 hover:bg-sky-50 dark:hover:bg-slate-800/70"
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
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 active:scale-[0.98] transition-all"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Admin .env &amp; Pegawai</span>
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 active:scale-[0.98] transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar ({user.name})</span>
                </button>
              </>
            ) : (
              <>
                {PUBLIC_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === "/" && activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={item.href}
                      onClick={(e) => handlePublicNavClick(e, item.id)}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all active:scale-[0.98] ${
                        isActive
                          ? "bg-sky-600 text-white shadow-sm"
                          : "text-slate-700 dark:text-slate-300 hover:bg-sky-50 dark:hover:bg-slate-800/70"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </a>
                  );
                })}
                <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold bg-sky-600 hover:bg-sky-700 active:scale-[0.98] text-white shadow-sm transition-all"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Login Petugas / Admin</span>
                  </Link>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
