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
  Bot,
  Bell,
  Cookie,
  CheckCircle2,
  AlertTriangle,
  Trash2,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { LiquidNavbar, type LiquidNavItem, type NimbusFx } from "@/components/ui/liquid-glass-navbar";
import { useAuth } from "@/lib/auth";
import { fetchApi } from "@/lib/api";
import { DEFAULT_LANDING_SETTINGS, LandingSettings, resolveLandingMediaUrl } from "@/lib/landing";
import {
  COOKIE_CONSENT_KEY,
  clearIslandFeed,
  markAllIslandRead,
  notifyIsland,
  readIslandFeed,
  saveCookieConsent,
  type IslandFeedItem,
  type IslandStatus,
} from "@/lib/island";

const STAFF_NAV_ITEMS: {
  href: string;
  label: string;
  icon: typeof Activity;
  fx: NimbusFx;
  roles: string[];
}[] = [
  { href: "/dashboard", label: "Dashboard", icon: Activity, fx: "glow", roles: ["admin", "nakes", "kemenkes", "dokter_paru"] },
  { href: "/kemenkes", label: "Panel Kemenkes (Monev)", icon: ShieldCheck, fx: "glow", roles: ["admin", "kemenkes"] },
  { href: "/ocr", label: "Daftar KTP (OCR)", icon: Scan, fx: "pop", roles: ["admin", "nakes"] },
  { href: "/tbc", label: "TBC Scan Toraks", icon: Stethoscope, fx: "drop", roles: ["admin", "nakes", "kemenkes", "dokter_paru"] },
  { href: "/medgemma", label: "MedGemma & Prompt TBC", icon: Bot, fx: "glow", roles: ["admin", "nakes", "kemenkes", "dokter_paru"] },
  { href: "/gis", label: "Peta GIS Kesehatan", icon: MapPin, fx: "spin", roles: ["admin", "nakes", "kemenkes", "dokter_paru"] },
  { href: "/tatalaksana", label: "Tatalaksana & Agregat", icon: FileText, fx: "wave", roles: ["admin", "nakes", "kemenkes"] },
  { href: "/satusehat", label: "SATUSEHAT FHIR", icon: Database, fx: "plane", roles: ["admin", "nakes", "kemenkes"] },
  { href: "/profile", label: "Profil & Keamanan", icon: ShieldCheck, fx: "glow", roles: ["admin", "nakes", "kemenkes", "dokter_paru"] },
];

const PUBLIC_NAV_ITEMS: { id: string; href: string; label: string; icon: typeof Home; fx: NimbusFx }[] = [
  { id: "hero", href: "/", label: "Beranda", icon: Home, fx: "glow" },
  { id: "cek-tbc", href: "/#cek-tbc", label: "Cek Mandiri TBC", icon: Stethoscope, fx: "drop" },
  { id: "jadwal", href: "/#jadwal", label: "Jadwal CKG", icon: Calendar, fx: "spin" },
  { id: "peta", href: "/#peta", label: "Peta Kesehatan", icon: MapPin, fx: "wave" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [cookiePending, setCookiePending] = useState(false);
  const [feedItems, setFeedItems] = useState<IslandFeedItem[]>([]);
  const [activeSection, setActiveSection] = useState<string>("hero");
  const [scrolled, setScrolled] = useState(false);
  const [islandNotice, setIslandNotice] = useState<{
    status: IslandStatus;
    title?: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    setFeedItems(readIslandFeed());
    try {
      const savedCookie = localStorage.getItem(COOKIE_CONSENT_KEY);
      if (!savedCookie) setCookiePending(true);
    } catch {
      // ignore
    }

    // First-visit welcome greeting for public visitors
    try {
      if (!localStorage.getItem("nusa_token") && !sessionStorage.getItem("nusa_public_welcomed")) {
        sessionStorage.setItem("nusa_public_welcomed", "1");
        setTimeout(() => {
          notifyIsland({
            status: "info",
            title: "Selamat Datang",
            message: "Selamat datang di NUSA Sehati • Layanan Kesehatan Terpadu",
            durationMs: 3600,
          });
        }, 450);
      }
    } catch {
      // ignore
    }

    let timer: ReturnType<typeof setTimeout> | null = null;
    const onNotify = (e: Event) => {
      const custom = e as CustomEvent<{
        status: IslandStatus;
        title?: string;
        message: string;
        durationMs?: number;
      }>;
      if (!custom.detail) return;
      setIslandNotice({
        status: custom.detail.status,
        title: custom.detail.title,
        message: custom.detail.message,
      });
      if (timer) clearTimeout(timer);
      if (custom.detail.status !== "loading") {
        timer = setTimeout(
          () => setIslandNotice(null),
          custom.detail.durationMs ?? (custom.detail.status === "error" ? 6000 : 4200)
        );
      }
    };

    const syncFeed = () => setFeedItems(readIslandFeed());

    window.addEventListener("nusa-island-notify", onNotify);
    window.addEventListener("nusa-island-feed", syncFeed);
    window.addEventListener("storage", syncFeed);
    return () => {
      window.removeEventListener("nusa-island-notify", onNotify);
      window.removeEventListener("nusa-island-feed", syncFeed);
      window.removeEventListener("storage", syncFeed);
      if (timer) clearTimeout(timer);
    };
  }, []);

  // Reload per-account notification feed whenever user logs in / switches account
  useEffect(() => {
    setFeedItems(readIslandFeed());
  }, [user?.id]);

  // Welcome greeting when staff/doctor/admin opens web while logged in
  useEffect(() => {
    if (!user) return;
    try {
      const greeted = sessionStorage.getItem("nusa_staff_welcomed");
      if (greeted !== user.name) {
        sessionStorage.setItem("nusa_staff_welcomed", user.name);
        const firstName = user.role === "admin" ? "Admin Dinkes" : user.name.split(",")[0];
        notifyIsland({
          status: "success",
          title: "Selamat Datang",
          message: `Selamat datang, ${firstName}!`,
          durationMs: 3800,
        });
      }
    } catch {
      // ignore
    }
  }, [user]);

  // Sync important incoming TBC scan notifications across the web when logged in
  useEffect(() => {
    if (!user) return;
    let knownMaxId: number | null = null;

    const checkIncoming = async () => {
      const res = await fetchApi<{
        data?: Array<{
          id: number;
          patient_name: string;
          toraks_result?: string;
          doctor_feedback?: string;
        }>;
      }>("/tbc");
      const recs = res?.data || [];
      if (recs.length === 0) return;
      const latest = recs[0];
      if (knownMaxId === null) {
        knownMaxId = latest.id;
        return;
      }
      if (latest.id > knownMaxId) {
        knownMaxId = latest.id;
        notifyIsland({
          status: "info",
          title: "Antrean TBC Baru",
          message: `${latest.patient_name} • ${latest.toraks_result || "Scan Toraks masuk"}`,
          important: true,
          href: "/tbc",
          durationMs: 5500,
        });
      }
    };

    checkIncoming();
    const interval = setInterval(checkIncoming, 30000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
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

  const visibleStaffItems = user
    ? STAFF_NAV_ITEMS.filter((item) => item.roles.includes(user.role))
    : [];

  const staffCoreItems = user
    ? user.role === "dokter_paru"
      ? [
          { href: "/dashboard", label: "Dashboard", icon: Activity, fx: "glow" as NimbusFx },
          { href: "/tbc", label: "TBC Toraks", icon: Stethoscope, fx: "drop" as NimbusFx },
          { href: "/gis", label: "Peta GIS", icon: MapPin, fx: "spin" as NimbusFx },
        ]
      : user.role === "kemenkes"
      ? [
          { href: "/dashboard", label: "Dashboard", icon: Activity, fx: "glow" as NimbusFx },
          { href: "/kemenkes", label: "Monev Kemenkes", icon: ShieldCheck, fx: "drop" as NimbusFx },
          { href: "/gis", label: "Peta GIS", icon: MapPin, fx: "spin" as NimbusFx },
        ]
      : [
          { href: "/dashboard", label: "Dashboard", icon: Activity, fx: "glow" as NimbusFx },
          { href: "/ocr", label: "Daftar KTP", icon: Scan, fx: "pop" as NimbusFx },
          { href: "/tbc", label: "TBC Toraks", icon: Stethoscope, fx: "drop" as NimbusFx },
        ]
    : [];

  const liquidItems: LiquidNavItem[] = user
    ? staffCoreItems.map((item) => {
        const Icon = item.icon;
        return {
          label: item.label,
          href: item.href,
          icon: <Icon className="w-3.5 h-3.5" />,
          fx: item.fx,
        };
      })
    : PUBLIC_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return {
          label: item.label,
          href: item.href,
          icon: <Icon className="w-3.5 h-3.5" />,
          fx: item.fx,
        };
      });

  const activeLiquidIndex = user
    ? Math.max(
        0,
        staffCoreItems.findIndex((item) => item.href === pathname)
      )
    : Math.max(
        0,
        PUBLIC_NAV_ITEMS.findIndex((item) => pathname === "/" && item.id === activeSection)
      );

  const handleLiquidChange = (index: number) => {
    setMobileOpen(false);
    setNotifOpen(false);
    if (user) {
      const target = staffCoreItems[index];
      if (target) {
        notifyIsland({
          status: "info",
          message: `Membuka ${target.label}...`,
          durationMs: 1800,
        });
        router.push(target.href);
      }
      return;
    }
    const target = PUBLIC_NAV_ITEMS[index];
    if (!target) return;
    notifyIsland({
      status: "info",
      message: `Menuju ${target.label}`,
      durationMs: 1600,
    });
    if (pathname === "/") {
      setActiveSection(target.id);
      window.history.replaceState(null, "", target.id === "hero" ? "/" : `/#${target.id}`);
      if (target.id === "hero") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        document.getElementById(target.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else {
      router.push(target.href);
    }
  };

  const unreadCount = feedItems.filter((item) => !item.read).length;

  const handleCookieChoice = (choice: "all" | "essential") => {
    setCookiePending(false);
    saveCookieConsent(choice);
  };

  return (
    <div
      className={`fixed left-0 right-0 z-[2000] w-full px-3 sm:px-6 pointer-events-none transition-all duration-300 ${
        scrolled ? "top-2.5" : "top-3.5"
      }`}
    >
      <div className="mx-auto max-w-6xl flex items-center justify-center gap-2 sm:gap-2.5">
        {/* Scroll-Reactive & Size-Morphing Dynamic Island Floating Pill */}
        <motion.header
          layout
          initial={{ y: -18, opacity: 0, scale: 0.97 }}
          animate={{
            y: 0,
            opacity: 1,
            scale: scrolled ? 0.985 : 1,
          }}
          transition={{
            layout: { type: "spring", stiffness: 320, damping: 28 },
            type: "spring",
            stiffness: 340,
            damping: 28,
          }}
          style={{
            backgroundColor: islandNotice
              ? "rgba(35, 39, 43, 0.88)"
              : scrolled
              ? "rgba(45, 50, 54, 0.84)"
              : "rgba(59, 65, 70, 0.78)",
          }}
          className={`pointer-events-auto rounded-full backdrop-blur-2xl backdrop-saturate-[1.5] text-white transition-colors duration-200 min-w-0 ${
            islandNotice
              ? "w-full sm:w-auto sm:min-w-[440px] max-w-3xl px-3 sm:px-4 py-1.5 border border-white/35 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.34),0_18px_42px_-12px_rgba(23,23,23,0.55)]"
              : pathname === "/login"
              ? "w-full max-w-xl px-3.5 sm:px-4 py-2 border border-white/30 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.34),0_12px_32px_-10px_rgba(23,23,23,0.38)]"
              : scrolled
              ? "w-full max-w-4xl px-3 sm:px-4 py-1.5 border border-[#e03153]/45 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.3),inset_0_-1px_4px_rgba(0,0,0,0.35),0_18px_42px_-12px_rgba(23,23,23,0.5)]"
              : "w-full max-w-5xl px-3.5 sm:px-5 py-2 border border-white/30 dark:border-white/20 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.34),inset_0_-1px_4px_rgba(0,0,0,0.28),0_12px_32px_-10px_rgba(23,23,23,0.38)]"
          }`}
        >
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          {/* Clean 3D Tilted Editorial Brand Lockup */}
          <Link
            href={user ? "/dashboard" : "/"}
            onClick={() =>
              notifyIsland({
                status: "info",
                message: user ? "Membuka Dashboard..." : "Kembali ke Beranda",
                durationMs: 1600,
              })
            }
            className="flex items-center gap-1.5 group shrink-0 pl-0.5 sm:pl-1"
          >
            <img
              src={
                brand.logoUrl === "/nusa-logo.jpg" || brand.logoUrl === "/nusa-logo.png"
                  ? "/nusa-logo-light.png"
                  : brand.logoUrl
              }
              alt={`Logo ${brand.name}`}
              className="w-10 h-10 object-contain transition-transform duration-300 ease-out [transform:perspective(260px)_rotateY(-14deg)_rotateX(6deg)_rotateZ(-5deg)] group-hover:[transform:perspective(260px)_rotateY(-4deg)_rotateX(2deg)_rotateZ(-2deg)_scale(1.08)] group-active:scale-95"
              style={{
                filter:
                  "drop-shadow(1px 1px 0px rgba(255,255,255,0.28)) drop-shadow(2px 5px 8px rgba(0,0,0,0.45))",
              }}
            />
            <div className="leading-none -skew-x-3 transition-transform duration-300 group-hover:skew-x-0">
              <span className="block font-bold italic text-[15px] tracking-tight text-white [text-shadow:0_2px_6px_rgba(0,0,0,0.35)]">
                {brand.name}
              </span>
              <span className="hidden md:block text-[10px] font-medium text-[#e7e9eb]/80 mt-0.5 tracking-wide">
                Dinas Kesehatan
              </span>
            </div>
          </Link>

          {/* Center Liquid Glass Waterline Navigation or Live Island Notification (Responsive on Mobile too) */}
          <div
            className={`${
              islandNotice || cookiePending ? "flex" : "hidden lg:flex"
            } items-center justify-center min-w-0 flex-1 lg:flex-initial`}
          >
            <AnimatePresence mode="wait">
              {islandNotice ? (
                <motion.div
                  key={islandNotice.status + islandNotice.message}
                  initial={{ opacity: 0, scale: 0.9, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92, y: -4 }}
                  transition={{ type: "spring", stiffness: 360, damping: 26 }}
                  className={`flex items-center gap-2 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold border backdrop-blur-md shadow-sm max-w-full ${
                    islandNotice.status === "success"
                      ? "bg-emerald-500/30 border-emerald-400/70 text-white"
                      : islandNotice.status === "error"
                      ? "bg-[#e03153]/45 border-[#e03153]/90 text-white"
                      : islandNotice.status === "info"
                      ? "bg-sky-500/30 border-sky-400/70 text-white"
                      : "bg-white/15 border-white/30 text-white"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      islandNotice.status === "success"
                        ? "bg-emerald-400"
                        : islandNotice.status === "error"
                        ? "bg-[#ff6b86]"
                        : islandNotice.status === "info"
                        ? "bg-sky-300"
                        : "bg-white animate-ping"
                    }`}
                  />
                  <span className="max-w-[170px] sm:max-w-[290px] truncate">{islandNotice.message}</span>
                  {islandNotice.status !== "loading" && (
                    <button
                      type="button"
                      onClick={() => setIslandNotice(null)}
                      className="ml-1 p-0.5 rounded-full hover:bg-white/20 transition-colors"
                      aria-label="Tutup notifikasi"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </motion.div>
              ) : cookiePending ? (
                <motion.div
                  key="cookie-consent-island"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/25 text-[11px] font-semibold text-white"
                >
                  <Cookie className="w-3.5 h-3.5 text-[#ff8fa3] shrink-0" />
                  <span>Gunakan cookie sesi?</span>
                  <button
                    type="button"
                    onClick={() => handleCookieChoice("all")}
                    className="px-2.5 py-0.5 rounded-full bg-[#e03153] hover:bg-[#c82646] text-white text-[10px] font-bold transition-colors"
                  >
                    Terima
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCookieChoice("essential")}
                    className="px-2 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-white/90 text-[10px] font-semibold transition-colors"
                  >
                    Tolak
                  </button>
                </motion.div>
              ) : pathname === "/login" ? (
                <motion.div
                  key="login-island-idle"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-white/20 text-[11px] font-semibold text-white/90"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#e03153]" />
                  <span>Portal Login Petugas &amp; Dokter</span>
                </motion.div>
              ) : (
                <motion.div
                  key="liquid-nav"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <LiquidNavbar
                    tone="dark"
                    items={liquidItems}
                    active={activeLiquidIndex}
                    onChange={handleLiquidChange}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right Action Capsule */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {user ? (
              <div className="hidden sm:flex items-center gap-1.5">
                <Link
                  href="/profile"
                  onClick={() =>
                    notifyIsland({
                      status: "info",
                      message: `Membuka Profil ${user.role === "admin" ? "Admin Dinkes" : user.name.split(",")[0]}`,
                      durationMs: 1800,
                    })
                  }
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#e7e9eb]/60 dark:bg-zinc-900/60 border border-[#b8bcb3]/80 dark:border-zinc-700 text-[11px] hover:bg-[#e7e9eb] dark:hover:bg-zinc-800/60 active:scale-95 transition-all"
                  title="Buka Profil & Ganti Kata Sandi"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#e03153] dark:text-[#e03153] shrink-0" />
                  <span className="font-semibold text-slate-800 dark:text-slate-100 max-w-[160px] truncate whitespace-nowrap">
                    {user.role === "admin" ? "Admin Dinkes" : user.name.split(",")[0]}
                  </span>
                </Link>
                <button
                  onClick={() => {
                    notifyIsland({
                      status: "info",
                      message: "Keluar dari akun NUSA Sehati...",
                      durationMs: 2000,
                    });
                    handleLogout();
                  }}
                  className="p-2 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 active:scale-95 transition-all"
                  title="Keluar"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : pathname === "/login" ? (
              <Link
                href="/"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold text-xs transition-all"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Beranda</span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full liquid-btn-primary text-white font-semibold text-xs"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login Petugas</span>
              </Link>
            )}

            <div
              onClick={() =>
                notifyIsland({
                  status: "info",
                  message: "Tampilan tema diperbarui",
                  durationMs: 1500,
                })
              }
            >
              <ThemeToggle />
            </div>

            <button
              onClick={() => {
                setNotifOpen(false);
                setMobileOpen((prev) => {
                  const next = !prev;
                  notifyIsland({
                    status: "info",
                    message: next ? "Menu semua fitur dibuka" : "Menu fitur ditutup",
                    durationMs: 1500,
                  });
                  return next;
                });
              }}
              className={`${
                user ? "inline-flex" : "lg:hidden inline-flex"
              } items-center justify-center p-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white active:scale-95 transition-all`}
              aria-label="Buka menu fitur"
              title="Menu Semua Fitur"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </motion.header>

      {/* Round Notification Button beside Dynamic Island (Staff/Panel only, hidden on public landing & login) */}
      {user && pathname !== "/" && pathname !== "/login" && (
        <motion.button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            setNotifOpen((prev) => {
              const next = !prev;
              notifyIsland({
                status: "info",
                message: next
                  ? unreadCount > 0
                    ? `${unreadCount} notifikasi penting belum dibaca`
                    : "Pusat notifikasi dibuka"
                  : "Pusat notifikasi ditutup",
                durationMs: 1600,
              });
              return next;
            });
          }}
          whileTap={{ scale: 0.92 }}
          className="pointer-events-auto relative w-11 h-11 rounded-full shrink-0 flex items-center justify-center backdrop-blur-2xl backdrop-saturate-[1.5] bg-[#3b4146]/72 dark:bg-[#1c1e21]/78 border border-white/30 text-white shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.34),0_12px_28px_-10px_rgba(23,23,23,0.45)] hover:border-[#e03153]/70 transition-all"
          aria-label="Notifikasi Penting"
          title="Notifikasi Sistem & Sinkronisasi"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#e03153] text-white text-[10px] font-bold flex items-center justify-center shadow-sm border border-white/70">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </motion.button>
      )}
      </div>

      {/* Expandable Liquid Glass Notification Center (Staff/Panel only) */}
      <AnimatePresence>
        {user && pathname !== "/" && pathname !== "/login" && notifOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="pointer-events-auto max-w-sm ml-auto mr-0 sm:mr-6 mt-2 rounded-3xl liquid-glass p-4 space-y-3 shadow-2xl border border-[#b8bcb3]/70 dark:border-[#e03153]/25"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#e03153]" />
                <span className="text-xs font-bold text-[#171717] dark:text-white">
                  Notifikasi Penting
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {feedItems.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={markAllIslandRead}
                      className="text-[10px] font-semibold text-[#7a868c] hover:text-[#171717] dark:hover:text-white px-2 py-1 rounded-full hover:bg-black/5"
                    >
                      Tandai dibaca
                    </button>
                    <button
                      type="button"
                      onClick={clearIslandFeed}
                      className="p-1 rounded-full text-[#7a868c] hover:text-[#e03153]"
                      title="Bersihkan notifikasi"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {cookiePending && (
              <div className="p-3 rounded-2xl bg-[#e7e9eb]/80 dark:bg-zinc-800/80 border border-[#b8bcb3]/60 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Cookie className="w-4 h-4 text-[#e03153] shrink-0" />
                  <p className="text-[11px] font-medium text-[#171717] dark:text-zinc-200">
                    Izinkan cookie sesi NUSA Sehati?
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCookieChoice("all")}
                    className="px-2.5 py-1 rounded-full bg-[#171717] text-white text-[10px] font-bold"
                  >
                    Terima
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCookieChoice("essential")}
                    className="px-2 py-1 rounded-full bg-white text-[#7a868c] text-[10px] font-semibold border border-[#b8bcb3]"
                  >
                    Tolak
                  </button>
                </div>
              </div>
            )}

            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {feedItems.length > 0 ? (
                feedItems.map((item) => {
                  const Icon =
                    item.status === "error"
                      ? AlertTriangle
                      : item.status === "success"
                      ? CheckCircle2
                      : Bell;
                  const iconColor =
                    item.status === "error"
                      ? "text-[#e03153]"
                      : item.status === "success"
                      ? "text-emerald-600"
                      : "text-sky-600";
                  const content = (
                    <div
                      className={`p-3 rounded-2xl border transition-all ${
                        item.read
                          ? "bg-white/60 dark:bg-zinc-900/50 border-[#e7e9eb] dark:border-zinc-800"
                          : "bg-white dark:bg-zinc-900 border-[#e03153]/35 shadow-xs"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#171717] dark:text-white truncate">
                              {item.title}
                            </p>
                            {!item.read && (
                              <span className="w-2 h-2 rounded-full bg-[#e03153] shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-[#7a868c] dark:text-zinc-400 mt-0.5 leading-snug">
                            {item.message}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                  return item.href ? (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => {
                        markAllIslandRead();
                        setNotifOpen(false);
                      }}
                      className="block"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div key={item.id}>{content}</div>
                  );
                })
              ) : (
                <p className="text-xs text-center text-[#7a868c] py-5">
                  Belum ada notifikasi penting saat ini.
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expandable Dynamic Island Menu Sheet (Garis Tiga) */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className={`pointer-events-auto ${
              user ? "max-w-sm mr-auto sm:ml-auto sm:mr-6" : "lg:hidden max-w-md mx-auto"
            } mt-2 rounded-3xl liquid-glass p-3 space-y-1 shadow-2xl border border-[#b8bcb3]/70 dark:border-[#e03153]/20`}
          >
            {user ? (
              <>
                {visibleStaffItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all active:scale-[0.98] ${
                        isActive
                          ? "bg-[#e03153] text-white shadow-sm"
                          : "text-slate-700 dark:text-slate-300 hover:bg-[#e7e9eb]/70 dark:hover:bg-slate-800/70"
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
                          ? "bg-[#e03153] text-white shadow-sm"
                          : "text-slate-700 dark:text-slate-300 hover:bg-[#e7e9eb]/70 dark:hover:bg-slate-800/70"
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
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold bg-[#e03153] hover:bg-[#c82646] active:scale-[0.98] text-white shadow-sm transition-all"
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
