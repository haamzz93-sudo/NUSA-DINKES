"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, LogIn, UserCog, Stethoscope, AlertCircle } from "lucide-react";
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
      router.push(res.user.role === "admin" ? "/admin" : "/dashboard");
    } else {
      setError(res.message || "Gagal login.");
    }
  };

  const fillDemo = (role: "nakes" | "admin") => {
    setError("");
    if (role === "admin") {
      setEmail("admin@dinkes.madiun.go.id");
      setPassword("password123");
    } else {
      setEmail("novirosi1989@gmail.com");
      setPassword("password123");
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <div className="p-6 sm:p-8 rounded-2xl liquid-glass border-t-4 border-t-green-700 shadow-lg space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-green-700 text-yellow-300 flex items-center justify-center mx-auto shadow-md border border-yellow-400/50">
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 dark:border-green-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-600"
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 dark:border-green-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-green-700 hover:bg-green-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md border-b-2 border-yellow-400 transition-colors"
          >
            <LogIn className="w-4 h-4 text-yellow-300" />
            <span>{loading ? "Memverifikasi..." : "MASUK KE PANEL"}</span>
          </button>
        </form>

        {/* Quick Demo Credential Selector */}
        <div className="pt-4 border-t border-green-200/70 dark:border-green-800/60 space-y-2">
          <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
            Akun Uji Cepat (Klik untuk mengisi form):
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => fillDemo("nakes")}
              className="p-2.5 rounded-xl border border-green-200 dark:border-green-800 hover:bg-green-50 dark:hover:bg-green-950/40 text-left transition-colors"
            >
              <div className="flex items-center gap-1.5 font-bold text-green-800 dark:text-green-300">
                <Stethoscope className="w-3.5 h-3.5" />
                <span>Pegawai Nakes</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">Puskesmas Jiwan</span>
            </button>

            <button
              type="button"
              onClick={() => fillDemo("admin")}
              className="p-2.5 rounded-xl border border-yellow-300 dark:border-yellow-700/60 hover:bg-yellow-50 dark:hover:bg-yellow-950/30 text-left transition-colors"
            >
              <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-yellow-300">
                <UserCog className="w-3.5 h-3.5" />
                <span>Admin Dinkes</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">Kelola .env &amp; User</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
