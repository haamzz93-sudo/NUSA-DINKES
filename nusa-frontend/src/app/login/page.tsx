"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  LogIn,
  UserCog,
  Stethoscope,
  AlertCircle,
  Building2,
  Loader2,
  Eye,
  EyeOff,
  KeyRound,
  Send,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { fetchApiWithStatus } from "@/lib/api";
import { notifyIsland } from "@/lib/island";
import { PeelSticker } from "@/components/ui/peel-sticker";
import { CinematicFooter } from "@/components/ui/motion-footer";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("novirosi1989@gmail.com");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotReason, setForgotReason] = useState("");
  const [forgotNewPass, setForgotNewPass] = useState("");
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotSuccess(null);
    setError("");
    setForgotBusy(true);
    const res = await fetchApiWithStatus<{ message?: string }>("/auth/forgot-password-request", {
      method: "POST",
      body: JSON.stringify({
        email: forgotEmail.trim() || email.trim(),
        reason: forgotReason.trim(),
        requested_password: forgotNewPass.trim() || null,
      }),
    });
    setForgotBusy(false);

    if (res.ok) {
      const msg = res.data?.message || "Permintaan reset sandi terkirim ke Admin Dinas Kesehatan.";
      setForgotSuccess(msg);
      setForgotReason("");
      setForgotNewPass("");
      notifyIsland({
        status: "success",
        title: "Permintaan Terkirim",
        message: msg,
        important: true,
      });
    } else {
      setError(res.data?.message || "Gagal mengirim permintaan reset sandi.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    notifyIsland({
      status: "loading",
      message: "Memverifikasi akun NUSA Sehati...",
    });

    const res = await login(email, password);
    setLoading(false);

    if (res.ok && res.user) {
      const firstName = res.user.name.split(",")[0];
      try {
        sessionStorage.setItem("nusa_staff_welcomed", res.user.name);
      } catch {
        // ignore
      }
      notifyIsland({
        status: "success",
        title: "Login Berhasil",
        message: `Selamat datang, ${firstName}!`,
        important: true,
        durationMs: 4200,
      });
      if (res.user.role === "admin") {
        router.push("/admin");
      } else if (res.user.role === "kemenkes") {
        router.push("/kemenkes");
      } else {
        router.push("/dashboard");
      }
    } else {
      const msg = res.message || "Email atau kata sandi salah.";
      setError(msg);
      notifyIsland({
        status: "error",
        title: "Login Gagal",
        message: `Login Gagal — ${msg}`,
        important: true,
      });
    }
  };

  const fillDemo = (role: "nakes" | "admin" | "kemenkes" | "dokter_paru") => {
    setError("");
    if (role === "admin") {
      setEmail("admin@dinkes.madiun.go.id");
      setPassword("password123");
    } else if (role === "kemenkes") {
      setEmail("kemenkes@kemkes.go.id");
      setPassword("password123");
    } else if (role === "dokter_paru") {
      setEmail("dokter.paru@rsud.madiun.go.id");
      setPassword("password123");
    } else {
      setEmail("novirosi1989@gmail.com");
      setPassword("password123");
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#f5f6f7] dark:bg-[#09090b] overflow-x-hidden">
      {/* Architectural Grid + Giant NUSA SEHATI Silhouette Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundSize: "56px 56px",
          backgroundImage:
            "linear-gradient(to right, rgba(23,23,23,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(23,23,23,0.04) 1px, transparent 1px)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-0 whitespace-nowrap font-black tracking-[-0.05em] select-none opacity-[0.045] dark:opacity-[0.06]"
        style={{ fontSize: "15vw" }}
      >
        NUSA SEHATI
      </div>

      {/* Main Split-Screen Liquid Glass Container */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 pt-24 pb-14">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Panel: Full Sticker Visual (Peelable) */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="hidden lg:flex lg:col-span-6 flex-col"
          >
            <div className="relative flex-1 rounded-3xl liquid-glass p-3.5 flex flex-col justify-between gap-3.5 shadow-2xl">
              <PeelSticker
                src="/nusa-char-login-v2.jpg"
                alt="Tim Dokter dan Perawat NUSA Sehati"
                className="flex-1 w-full min-h-[340px]"
                backLabel="NUSA"
              />
              <div className="px-1 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-[#171717] dark:text-white">
                      Portal Klinis Puskesmas &amp; Dinkes Kab. Madiun
                    </p>
                    <p className="text-[11px] text-[#7a868c] dark:text-zinc-400">
                      Fitur lengkap setelah masuk untuk Nakes, Dokter Paru, Admin &amp; Kemenkes:
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#e03153] text-white font-mono text-[10px] font-bold shrink-0">
                    v2.0
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-white/75 dark:bg-zinc-900/70 border border-[#b8bcb3]/60 dark:border-zinc-800">
                    <span className="font-bold text-[#171717] dark:text-white block">1. e-KTP OCR 2 Detik</span>
                    <span className="text-[10px] text-[#7a868c] dark:text-zinc-400">Registrasi cepat pasien CKG &amp; TBC</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/75 dark:bg-zinc-900/70 border border-[#b8bcb3]/60 dark:border-zinc-800">
                    <span className="font-bold text-[#171717] dark:text-white block">2. Scan Toraks TBC AI</span>
                    <span className="text-[10px] text-[#7a868c] dark:text-zinc-400">DenseNet121 × MedGemma 2 + Verifikasi Sp.P</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/75 dark:bg-zinc-900/70 border border-[#b8bcb3]/60 dark:border-zinc-800">
                    <span className="font-bold text-[#171717] dark:text-white block">3. Peta GIS 15 Kec.</span>
                    <span className="text-[10px] text-[#7a868c] dark:text-zinc-400">Pelacakan kontak Klaster 4 &amp; PTM</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/75 dark:bg-zinc-900/70 border border-[#b8bcb3]/60 dark:border-zinc-800">
                    <span className="font-bold text-[#171717] dark:text-white block">4. SATUSEHAT &amp; Tatalaksana</span>
                    <span className="text-[10px] text-[#7a868c] dark:text-zinc-400">Rekam medis FHIR Kemenkes &amp; OAT</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Panel: Liquid Glass Auth Form */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: 0.06 }}
            className="lg:col-span-6 flex items-center justify-center"
          >
            <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl liquid-glass border-t-4 border-t-[#e03153] shadow-2xl space-y-6">
              <div className="flex items-center gap-3">
                <img
                  src="/nusa-logo.png"
                  alt="Logo NUSA Sehati"
                  className="w-11 h-11 object-contain dark:hidden"
                />
                <img
                  src="/nusa-logo-light.png"
                  alt="Logo NUSA Sehati"
                  className="w-11 h-11 object-contain hidden dark:block"
                />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#e03153]">
                    Akses Petugas &amp; Dokter
                  </span>
                  <h1 className="text-xl font-extrabold text-[#171717] dark:text-white leading-tight">
                    Login NUSA Sehati
                  </h1>
                </div>
              </div>

              <p className="text-xs text-[#4a5258] dark:text-zinc-300 leading-relaxed">
                Masuk untuk mengakses Panel Klinis, Scan KTP OCR, Pembacaan Toraks TBC, dan Pengaturan Sistem.
              </p>

              {error && (
                <div className="p-3 rounded-xl bg-[#e03153]/10 border border-[#e03153]/40 text-xs text-[#c82646] dark:text-[#fda4af] flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#171717] dark:text-zinc-200 mb-1.5">
                    Email Pegawai / Admin
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#b8bcb3] dark:border-zinc-700 bg-white/80 dark:bg-zinc-900/80 text-[#171717] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#e03153]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block font-semibold text-[#171717] dark:text-zinc-200">
                      Kata Sandi
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotOpen((prev) => !prev);
                        setForgotEmail((prev) => prev || email);
                        setForgotSuccess(null);
                      }}
                      className="text-[11px] font-bold text-[#e03153] hover:underline cursor-pointer"
                    >
                      {forgotOpen ? "Tutup Lupa Sandi" : "Lupa kata sandi?"}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={loading}
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#b8bcb3] dark:border-zinc-700 bg-white/80 dark:bg-zinc-900/80 text-[#171717] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#e03153]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#7a868c] hover:text-[#171717] dark:hover:text-white cursor-pointer"
                      aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                      title={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-full liquid-btn-primary font-bold text-xs flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <LogIn className="w-4 h-4" />
                  )}
                  <span>{loading ? "Memverifikasi..." : "MASUK KE PANEL"}</span>
                </button>
              </form>

              {forgotOpen && (
                <form
                  onSubmit={handleForgotSubmit}
                  className="p-4 rounded-2xl bg-[#f5f6f7]/90 dark:bg-zinc-900/80 border border-[#b8bcb3]/70 dark:border-zinc-700 space-y-2.5 text-xs"
                >
                  <div className="flex items-center gap-1.5 font-bold text-[#171717] dark:text-white">
                    <KeyRound className="w-3.5 h-3.5 text-[#e03153]" />
                    <span>Ajukan Reset Kata Sandi ke Admin</span>
                  </div>
                  <p className="text-[11px] text-[#7a868c] dark:text-zinc-400 leading-snug">
                    Permintaan Anda akan muncul di panel Admin Dinkes (<code>/admin</code>) untuk disetujui dan diganti sandinya.
                  </p>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="Email akun pegawai Anda"
                    className="w-full px-3 py-2 rounded-xl border border-[#b8bcb3] dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[#171717] dark:text-white"
                  />
                  <input
                    type="text"
                    required
                    value={forgotReason}
                    onChange={(e) => setForgotReason(e.target.value)}
                    placeholder="Alasan (misal: Lupa kata sandi lama)"
                    className="w-full px-3 py-2 rounded-xl border border-[#b8bcb3] dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[#171717] dark:text-white"
                  />
                  <input
                    type="password"
                    minLength={6}
                    value={forgotNewPass}
                    onChange={(e) => setForgotNewPass(e.target.value)}
                    placeholder="Usulan sandi baru (opsional, min. 6)"
                    className="w-full px-3 py-2 rounded-xl border border-[#b8bcb3] dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[#171717] dark:text-white"
                  />
                  {forgotSuccess && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{forgotSuccess}</span>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={forgotBusy}
                    className="w-full py-2 rounded-full bg-[#171717] hover:bg-[#2a2c30] text-white font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-3 h-3 text-[#e03153]" />
                    <span>{forgotBusy ? "Mengirim ke Admin..." : "Kirim Permintaan Reset ke Admin"}</span>
                  </button>
                </form>
              )}

              {/* Quick Demo Credential Selector */}
              <div className="pt-4 border-t border-[#b8bcb3]/50 dark:border-zinc-800 space-y-2.5">
                <p className="text-[11px] font-bold text-[#7a868c] dark:text-zinc-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#e03153]" />
                  Akun Uji Cepat (Klik untuk mengisi form):
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => fillDemo("nakes")}
                    className="p-2.5 rounded-xl liquid-btn text-left"
                  >
                    <div className="flex items-center gap-1 font-bold text-[#171717]">
                      <Stethoscope className="w-3.5 h-3.5 text-[#e03153]" />
                      <span>Nakes</span>
                    </div>
                    <span className="text-[10px] text-[#7a868c] block mt-0.5">Mobil Rontgen</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => fillDemo("dokter_paru")}
                    className="p-2.5 rounded-xl liquid-btn text-left"
                  >
                    <div className="flex items-center gap-1 font-bold text-[#e03153]">
                      <Stethoscope className="w-3.5 h-3.5" />
                      <span>Dokter</span>
                    </div>
                    <span className="text-[10px] text-[#7a868c] block mt-0.5">Verifikasi RS</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => fillDemo("admin")}
                    className="p-2.5 rounded-xl liquid-btn text-left"
                  >
                    <div className="flex items-center gap-1 font-bold text-amber-700">
                      <UserCog className="w-3.5 h-3.5" />
                      <span>Admin</span>
                    </div>
                    <span className="text-[10px] text-[#7a868c] block mt-0.5">Dinkes (.env)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => fillDemo("kemenkes")}
                    className="p-2.5 rounded-xl liquid-btn text-left"
                  >
                    <div className="flex items-center gap-1 font-bold text-emerald-700">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Kemenkes</span>
                    </div>
                    <span className="text-[10px] text-[#7a868c] block mt-0.5">Monev Pusat</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <CinematicFooter />
    </div>
  );
}
