"use client";

import * as React from "react";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUp, Calendar, Clock, LogIn, Mail, MapPin, Phone, Stethoscope } from "lucide-react";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const STYLES = `
.cinematic-footer-wrapper {
  font-family: var(--font-poppins), sans-serif;
  -webkit-font-smoothing: antialiased;
  --pill-bg-1: color-mix(in oklch, var(--foreground) 4%, transparent);
  --pill-bg-2: color-mix(in oklch, var(--foreground) 1.5%, transparent);
  --pill-shadow: color-mix(in oklch, var(--background) 55%, transparent);
  --pill-highlight: color-mix(in oklch, var(--foreground) 12%, transparent);
  --pill-inset-shadow: color-mix(in oklch, var(--background) 75%, transparent);
  --pill-border: color-mix(in oklch, var(--foreground) 12%, transparent);
  --pill-bg-1-hover: color-mix(in oklch, var(--foreground) 9%, transparent);
  --pill-bg-2-hover: color-mix(in oklch, var(--foreground) 3%, transparent);
  --pill-border-hover: rgba(224, 49, 83, 0.45);
  --pill-shadow-hover: rgba(224, 49, 83, 0.18);
  --pill-highlight-hover: rgba(255, 255, 255, 0.35);
}

@keyframes footer-breathe {
  0% { transform: translate(-50%, -50%) scale(1); opacity: 0.55; }
  100% { transform: translate(-50%, -50%) scale(1.1); opacity: 0.95; }
}

@keyframes footer-scroll-marquee {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}

@keyframes footer-heartbeat {
  0%, 100% { transform: scale(1); filter: drop-shadow(0 0 5px rgba(224, 49, 83, 0.45)); }
  15%, 45% { transform: scale(1.22); filter: drop-shadow(0 0 10px rgba(224, 49, 83, 0.85)); }
  30% { transform: scale(1); }
}

.animate-footer-breathe {
  animation: footer-breathe 8s ease-in-out infinite alternate;
}

.animate-footer-scroll-marquee {
  animation: footer-scroll-marquee 38s linear infinite;
}

.animate-footer-heartbeat {
  animation: footer-heartbeat 2s cubic-bezier(0.25, 1, 0.5, 1) infinite;
}

.footer-bg-grid {
  background-size: 56px 56px;
  background-image:
    linear-gradient(to right, color-mix(in oklch, var(--foreground) 4%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in oklch, var(--foreground) 4%, transparent) 1px, transparent 1px);
  mask-image: linear-gradient(to bottom, transparent, black 30%, black 75%, transparent);
  -webkit-mask-image: linear-gradient(to bottom, transparent, black 30%, black 75%, transparent);
}

.footer-aurora {
  background: radial-gradient(
    circle at 50% 50%,
    rgba(224, 49, 83, 0.14) 0%,
    rgba(122, 134, 140, 0.14) 42%,
    transparent 72%
  );
}

.footer-glass-pill {
  background: linear-gradient(145deg, var(--pill-bg-1) 0%, var(--pill-bg-2) 100%);
  box-shadow:
    0 10px 30px -10px var(--pill-shadow),
    inset 0 1px 1px var(--pill-highlight),
    inset 0 -1px 2px var(--pill-inset-shadow);
  border: 1px solid var(--pill-border);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  transition: all 0.35s cubic-bezier(0.16, 1, 0.3, 1);
}

.footer-glass-pill:hover {
  background: linear-gradient(145deg, var(--pill-bg-1-hover) 0%, var(--pill-bg-2-hover) 100%);
  border-color: var(--pill-border-hover);
  box-shadow:
    0 18px 36px -10px var(--pill-shadow-hover),
    inset 0 1px 1px var(--pill-highlight-hover);
}

.footer-giant-bg-text {
  font-size: 16vw;
  line-height: 0.78;
  font-weight: 900;
  letter-spacing: -0.05em;
  color: transparent;
  -webkit-text-stroke: 1px color-mix(in oklch, var(--foreground) 6%, transparent);
  background: linear-gradient(180deg, color-mix(in oklch, var(--foreground) 10%, transparent) 0%, transparent 65%);
  -webkit-background-clip: text;
  background-clip: text;
}

.footer-text-glow {
  background: linear-gradient(180deg, var(--foreground) 0%, color-mix(in oklch, var(--foreground) 55%, transparent) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
`;

export type MagneticButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    as?: React.ElementType;
  };

export const MagneticButton = React.forwardRef<HTMLElement, MagneticButtonProps>(
  ({ className, children, as: Component = "button", ...props }, forwardedRef) => {
    const localRef = useRef<HTMLElement>(null);

    useEffect(() => {
      if (typeof window === "undefined") return;
      const element = localRef.current;
      if (!element) return;

      const ctx = gsap.context(() => {
        const handleMouseMove = (e: MouseEvent) => {
          const rect = element.getBoundingClientRect();
          const cx = rect.width / 2;
          const cy = rect.height / 2;
          const x = e.clientX - rect.left - cx;
          const y = e.clientY - rect.top - cy;

          gsap.to(element, {
            x: x * 0.35,
            y: y * 0.35,
            rotationX: -y * 0.12,
            rotationY: x * 0.12,
            scale: 1.04,
            ease: "power2.out",
            duration: 0.35,
          });
        };

        const handleMouseLeave = () => {
          gsap.to(element, {
            x: 0,
            y: 0,
            rotationX: 0,
            rotationY: 0,
            scale: 1,
            ease: "elastic.out(1, 0.35)",
            duration: 1.0,
          });
        };

        element.addEventListener("mousemove", handleMouseMove as EventListener);
        element.addEventListener("mouseleave", handleMouseLeave);

        return () => {
          element.removeEventListener("mousemove", handleMouseMove as EventListener);
          element.removeEventListener("mouseleave", handleMouseLeave);
        };
      }, element);

      return () => ctx.revert();
    }, []);

    return (
      <Component
        ref={(node: HTMLElement) => {
          (localRef as React.MutableRefObject<HTMLElement | null>).current = node;
          if (typeof forwardedRef === "function") forwardedRef(node);
          else if (forwardedRef) (forwardedRef as React.MutableRefObject<HTMLElement | null>).current = node;
        }}
        className={cn("cursor-pointer", className)}
        {...props}
      >
        {children}
      </Component>
    );
  },
);
MagneticButton.displayName = "MagneticButton";

const MarqueeItem = () => (
  <div className="flex items-center space-x-10 px-6">
    <span>Skrining TBC Mandiri</span> <span className="text-[#e03153]">✦</span>
    <span>Cek Kesehatan Gratis (CKG)</span> <span className="text-[#7a868c]">✦</span>
    <span>Hybrid CNN DenseNet121 × MedGemma 2</span> <span className="text-[#e03153]">✦</span>
    <span>Verifikasi Dokter Paru (Sp.P)</span> <span className="text-[#7a868c]">✦</span>
    <span>Peta GIS Kab. Madiun</span> <span className="text-[#e03153]">✦</span>
  </div>
);

export function CinematicFooter() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const giantTextRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!wrapperRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        giantTextRef.current,
        { y: 30, scale: 0.92, opacity: 0 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.7,
          ease: "power2.out",
          scrollTrigger: {
            trigger: wrapperRef.current,
            start: "top 85%",
            once: true,
          },
        },
      );

      gsap.fromTo(
        [headingRef.current, linksRef.current],
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: wrapperRef.current,
            start: "top 80%",
            once: true,
          },
        },
      );
    }, wrapperRef);

    return () => ctx.revert();
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />

      <footer
        ref={wrapperRef}
        className="relative z-20 flex min-h-[440px] w-full flex-col justify-between overflow-hidden border-t border-[#b8bcb3]/60 dark:border-white/10 bg-[#e7e9eb]/95 dark:bg-[#09090b] text-[#171717] dark:text-white cinematic-footer-wrapper pt-20 pb-8"
      >
        <div className="footer-aurora absolute left-1/2 top-1/2 h-[380px] w-[80vw] -translate-x-1/2 -translate-y-1/2 animate-footer-breathe rounded-[50%] blur-[80px] pointer-events-none z-0" />
        <div className="footer-bg-grid absolute inset-0 z-0 pointer-events-none" />

        <div
          ref={giantTextRef}
          className="footer-giant-bg-text absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap z-0 pointer-events-none select-none"
        >
          NUSA SEHATI
        </div>

        {/* Diagonal Sleek Marquee */}
        <div className="absolute top-6 left-0 w-full overflow-hidden border-y border-[#b8bcb3]/70 dark:border-white/15 bg-white/85 dark:bg-zinc-900/80 backdrop-blur-md py-2.5 z-10 -rotate-1 scale-105 shadow-sm">
          <div className="flex w-max animate-footer-scroll-marquee text-xs font-bold tracking-[0.2em] text-[#171717]/80 dark:text-zinc-300 uppercase">
            <MarqueeItem />
            <MarqueeItem />
          </div>
        </div>

        {/* Main Center Content */}
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pt-8 pb-6 w-full max-w-6xl mx-auto">
          <h2
            ref={headingRef}
            className="text-3xl sm:text-4xl md:text-5xl font-black text-[#171717] dark:text-white tracking-tight mb-3 text-center"
          >
            Mulai Cek TBC &amp; Hadir Cek CKG.
          </h2>
          <p className="text-xs sm:text-sm text-[#4a5258] dark:text-zinc-400 text-center max-w-2xl mb-6">
            Skrining TBC mandiri berbantuan AI serta Cek Kesehatan Gratis (CKG) di seluruh Puskesmas &amp; Mobil Rontgen Kabupaten Madiun.
          </p>

          <div ref={linksRef} className="flex flex-col items-center gap-8 w-full">
            <div className="flex flex-wrap justify-center gap-3 w-full">
              <MagneticButton
                as="a"
                href="#cek-tbc"
                className="liquid-btn-primary px-6 py-3 rounded-full font-bold text-sm flex items-center gap-2"
              >
                <Stethoscope className="w-4 h-4" />
                <span>Mulai Cek TBC Mandiri</span>
              </MagneticButton>

              <MagneticButton
                as="a"
                href="#jadwal"
                className="liquid-btn px-6 py-3 rounded-full text-[#171717] font-bold text-sm flex items-center gap-2"
              >
                <Calendar className="w-4 h-4 text-[#e03153]" />
                <span>Hadir Cek CKG Gratis</span>
              </MagneticButton>
            </div>

            {/* Structured Institutional Footer Columns */}
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-6 border-t border-[#b8bcb3]/60 dark:border-white/10 text-left">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <img src="/nusa-logo.png" alt="Logo NUSA Sehati" className="w-7 h-7 object-contain dark:hidden" />
                  <img src="/nusa-logo-light.png" alt="Logo NUSA Sehati" className="w-7 h-7 object-contain hidden dark:block" />
                  <div>
                    <p className="font-bold text-sm text-[#171717] dark:text-white leading-none">NUSA Sehati</p>
                    <p className="text-[11px] text-[#7a868c] dark:text-zinc-400 mt-0.5">Dinas Kesehatan Kab. Madiun</p>
                  </div>
                </div>
                <p className="text-xs text-[#4a5258] dark:text-zinc-400 leading-relaxed">
                  Platform surveilans TBC berbasis Hybrid CNN DenseNet121 × MedGemma 2 dan layanan CKG terintegrasi SATUSEHAT Kemenkes RI.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#171717] dark:text-white">
                  Layanan Utama
                </p>
                <ul className="space-y-1.5 text-xs text-[#4a5258] dark:text-zinc-400">
                  <li>
                    <a href="#cek-tbc" className="hover:text-[#e03153] transition-colors inline-flex items-center gap-1.5">
                      <Stethoscope className="w-3.5 h-3.5 text-[#e03153]" />
                      Cek Mandiri TBC &amp; X-Ray
                    </a>
                  </li>
                  <li>
                    <a href="#jadwal" className="hover:text-[#e03153] transition-colors inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#e03153]" />
                      Jadwal Cek CKG Puskesmas
                    </a>
                  </li>
                  <li>
                    <a href="#peta" className="hover:text-[#e03153] transition-colors inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#e03153]" />
                      Peta Sebaran GIS Madiun
                    </a>
                  </li>
                  <li>
                    <Link href="/login" className="hover:text-[#e03153] transition-colors inline-flex items-center gap-1.5">
                      <LogIn className="w-3.5 h-3.5 text-[#e03153]" />
                      Portal Nakes &amp; Dokter Paru
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#171717] dark:text-white">
                  Kontak &amp; Email Resmi
                </p>
                <ul className="space-y-1.5 text-xs text-[#4a5258] dark:text-zinc-400">
                  <li>
                    <a
                      href="mailto:dinkes@madiunkab.go.id"
                      className="hover:text-[#e03153] transition-colors inline-flex items-center gap-1.5"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#e03153] shrink-0" />
                      <span>dinkes@madiunkab.go.id</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href="mailto:nusa.sehati@unsmadiun.id"
                      className="hover:text-[#e03153] transition-colors inline-flex items-center gap-1.5"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#7a868c] shrink-0" />
                      <span>nusa.sehati@unsmadiun.id</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href="tel:+62351462920"
                      className="hover:text-[#e03153] transition-colors inline-flex items-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#e03153] shrink-0" />
                      <span>(0351) 462920 • Hotline TBC/CKG</span>
                    </a>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#171717] dark:text-white">
                  Lokasi &amp; Jam Layanan
                </p>
                <div className="space-y-1.5 text-xs text-[#4a5258] dark:text-zinc-400">
                  <p className="inline-flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#e03153] shrink-0 mt-0.5" />
                    <span>Jl. Raya Madiun–Solo KM 4, Jiwan, Kabupaten Madiun, Jawa Timur</span>
                  </p>
                  <p className="inline-flex items-start gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#7a868c] shrink-0 mt-0.5" />
                    <span>Senin–Kamis: 07.30–14.30 WIB • Jumat–Sabtu: 07.30–11.30 WIB</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Credits */}
        <div className="relative z-20 w-full pt-4 px-6 md:px-12 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-[#4a5258] dark:text-zinc-400 text-[11px] font-semibold tracking-wider uppercase order-2 md:order-1">
            © 2026 NUSA Sehati • Dinas Kesehatan Kab. Madiun
          </div>

          <div className="footer-glass-pill px-5 py-2 rounded-full flex items-center gap-2 order-1 md:order-2 cursor-default">
            <img src="/nusa-logo.png" alt="Logo NUSA Sehati" className="w-5 h-5 object-contain dark:hidden" />
            <img src="/nusa-logo-light.png" alt="Logo NUSA Sehati" className="w-5 h-5 object-contain hidden dark:block" />
            <span className="text-[#4a5258] dark:text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
              Terintegrasi
            </span>
            <span className="animate-footer-heartbeat text-sm text-[#e03153]">❤</span>
            <span className="text-[#171717] dark:text-white font-bold text-xs">SATUSEHAT RI</span>
          </div>

          <MagneticButton
            as="button"
            onClick={scrollToTop}
            aria-label="Kembali ke atas"
            className="w-10 h-10 rounded-full footer-glass-pill flex items-center justify-center text-[#171717] dark:text-zinc-200 group order-3"
          >
            <ArrowUp className="w-4 h-4 transform group-hover:-translate-y-1 transition-transform duration-300" />
          </MagneticButton>
        </div>
      </footer>
    </>
  );
}
