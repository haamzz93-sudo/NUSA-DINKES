"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ShieldAlert } from "lucide-react";
import Link from "next/link";

export function AuthGuard({
  children,
  requiredRole,
}: {
  children: React.ReactNode;
  requiredRole?: "admin" | "nakes";
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-xs font-medium text-green-700 dark:text-green-300">
        Memverifikasi sesi petugas kesehatan...
      </div>
    );
  }

  if (requiredRole === "admin" && user.role !== "admin") {
    return (
      <div className="max-w-lg mx-auto my-16 p-6 rounded-2xl liquid-glass border border-rose-300 text-center space-y-3">
        <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Akses Terbatas (Khusus Admin)</h2>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Halaman pengaturan <code>.env</code> dan manajemen pegawai hanya dapat diakses oleh akun Administrator Dinas Kesehatan.
        </p>
        <Link
          href="/dashboard"
          className="inline-block px-4 py-2 rounded-xl bg-green-700 text-white text-xs font-semibold"
        >
          Kembali ke Dashboard Petugas
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
