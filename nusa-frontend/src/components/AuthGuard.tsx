"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, type AuthUser } from "@/lib/auth";
import { ShieldAlert } from "lucide-react";
import Link from "next/link";

export function AuthGuard({
  children,
  requiredRole,
}: {
  children: React.ReactNode;
  requiredRole?: AuthUser["role"] | Array<AuthUser["role"]>;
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
      <div className="min-h-[60vh] flex items-center justify-center text-xs font-medium text-[#e03153] dark:text-[#e7e9eb]">
        Memverifikasi sesi petugas kesehatan...
      </div>
    );
  }

  const allowedRoles = requiredRole
    ? Array.isArray(requiredRole)
      ? requiredRole
      : [requiredRole]
    : null;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="max-w-lg mx-auto my-16 p-6 rounded-2xl liquid-glass border border-rose-300 text-center space-y-3">
        <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Akses Terbatas ({allowedRoles.join(" / ").toUpperCase()})
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Halaman ini hanya dapat diakses oleh peran <strong>{allowedRoles.join(" atau ")}</strong>.
        </p>
        <Link
          href="/dashboard"
          className="inline-block px-4 py-2 rounded-xl bg-[#e03153] text-white text-xs font-semibold"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
