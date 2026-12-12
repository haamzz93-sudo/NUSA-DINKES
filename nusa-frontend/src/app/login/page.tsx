"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, LogIn, UserCog, Stethoscope, AlertCircle, Building2 } from "lucide-react";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("novirosi1989@gmail.com");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await login(email, password);
    setLoading(false);

    if (res.ok && res.user) {
      if (res.user.role === "admin") {
        router.push("/admin");
      } else if (res.user.role === "kemenkes") {
        router.push("/kemenkes");
      } else {
        router.push("/dashboard");
      }
    } else {
      setError(res.message || "Gagal login.");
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
    <div className="relative min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-12">
      <div
        className="fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat opacity-40 dark:opacity-15 pointer-events-none"
        style={{ backgroundImage: "url('/nusa-bg.jpg')" }}
      />
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Character Showcase */}
        <div className="hidden lg:block lg:col-span-6">
          <div className="p-4 rounded-3xl liquid-glass border border-sky-200/70 dark:border-sky-800/60 shadow-xl space-y-3">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-sky-50 dark:bg-slate-900">
              <img
                src="/nusa-char-login.jpg"
                alt="Tim Dokter dan Perawat NUSA Sehati"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="px-2 pb-1 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">Portal Klinis Puskesmas &amp; Dinkes</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Terintegrasi e-KTP OCR, AI Radiologi TBC &amp; SATUSEHAT
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200 font-mono text-[10px] font-bold">
                v2.0
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 w-full max-w-md mx-auto space-y-6">
        <div className="p-6 sm:p-8 rounded-2xl liquid-glass border-t-4 border-t-sky-600 shadow-lg space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-sky-600 text-sky-200 flex items-center justify-center mx-auto shadow-md border border-sky-300/50">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Login Pegawai Kesehatan &amp; Admin
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Masuk untuk mengakses Panel Klinis NUSA Sehati, Scan KTP OCR, Scan Toraks TBC, dan Pengaturan Sistem.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Email Pegawai / Admin
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Kata Sandi
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md  transition-colors"
          >
            <LogIn className="w-4 h-4 text-sky-200" />
            <span>{loading ? "Memverifikasi..." : "MASUK KE PANEL"}</span>
          </button>
        </form>

        {/* Quick Demo Credential Selector */}
        <div className="pt-4 border-t border-slate-200/70 dark:border-slate-700/60 space-y-2">
          <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
            Akun Uji Cepat (Klik untuk mengisi form):
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => fillDemo("nakes")}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-sky-50 dark:hover:bg-sky-950/40 text-left transition-colors"
            >
              <div className="flex items-center gap-1.5 font-bold text-sky-700 dark:text-sky-300">
                <Stethoscope className="w-3.5 h-3.5" />
                <span>Nakes</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">Mobil Rontgen</span>
            </button>

            <button
              type="button"
              onClick={() => fillDemo("dokter_paru")}
              className="p-2.5 rounded-xl border border-rose-200 dark:border-rose-700/60 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-left transition-colors"
            >
              <div className="flex items-center gap-1.5 font-bold text-rose-700 dark:text-rose-300">
                <Stethoscope className="w-3.5 h-3.5" />
                <span>Dokter Paru</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">Verifikasi RS</span>
            </button>

            <button
              type="button"
              onClick={() => fillDemo("admin")}
              className="p-2.5 rounded-xl border border-amber-200 dark:border-amber-700/60 hover:bg-amber-50 dark:hover:bg-amber-950/30 text-left transition-colors"
            >
              <div className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-300">
                <UserCog className="w-3.5 h-3.5" />
                <span>Admin</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">Dinkes (.env)</span>
            </button>

            <button
              type="button"
              onClick={() => fillDemo("kemenkes")}
              className="p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-700/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-left transition-colors"
            >
              <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                <Building2 className="w-3.5 h-3.5" />
                <span>Kemenkes</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">Monev Pusat</span>
            </button>
          </div>
        </div>
      </div>
      </div>
      </div>
    </div>
  );
}
