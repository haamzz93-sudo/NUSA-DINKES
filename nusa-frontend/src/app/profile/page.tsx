"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  User,
  KeyRound,
  Send,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
  ArrowLeft,
  Save,
} from "lucide-react";
import { AuthGuard } from "@/components/AuthGuard";
import { useAuth, type AuthUser } from "@/lib/auth";
import { fetchApi, fetchApiWithStatus } from "@/lib/api";
import { notifyIsland } from "@/lib/island";

interface PasswordRequestItem {
  id: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  admin_note?: string | null;
  created_at: string;
  resolved_at?: string | null;
}

export default function ProfilePage() {
  const { user, updateLocalUser } = useAuth();

  const [name, setName] = useState("");
  const [nik, setNik] = useState("");
  const [jabatan, setJabatan] = useState("");
  const [faskes, setFaskes] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [resetReason, setResetReason] = useState("");
  const [requestedPassword, setRequestedPassword] = useState("");
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [myRequests, setMyRequests] = useState<PasswordRequestItem[]>([]);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setNik(user.nik || "");
    setJabatan(user.jabatan || "");
    setFaskes(user.faskes || "");
    fetchApi<{ requests?: PasswordRequestItem[] }>("/auth/password-requests").then((res) => {
      if (res?.requests) setMyRequests(res.requests);
    });
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSavingProfile(true);
    const res = await fetchApiWithStatus<{ user?: AuthUser; message?: string }>("/auth/profile", {
      method: "PUT",
      body: JSON.stringify({
        name: name.trim(),
        nik: nik.trim() || null,
        jabatan: jabatan.trim() || null,
        faskes: faskes.trim() || null,
      }),
    });
    setSavingProfile(false);

    if (res.ok && res.data?.user) {
      updateLocalUser(res.data.user);
      notifyIsland({
        status: "success",
        title: "Profil Diperbarui",
        message: `Profil ${res.data.user.name.split(",")[0]} berhasil disimpan`,
        important: true,
      });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      notifyIsland({
        status: "error",
        title: "Kata Sandi Terlalu Pendek",
        message: "Kata sandi baru minimal 6 karakter",
        important: true,
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      notifyIsland({
        status: "error",
        title: "Konfirmasi Tidak Cocok",
        message: "Konfirmasi kata sandi baru tidak sesuai",
        important: true,
      });
      return;
    }

    setSavingPassword(true);
    const res = await fetchApiWithStatus<{ message?: string }>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    });
    setSavingPassword(false);

    if (res.ok) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      notifyIsland({
        status: "success",
        title: "Kata Sandi Diperbarui",
        message: "Kata sandi akun berhasil diganti",
        important: true,
      });
    }
  };

  const handleRequestResetToAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetReason.trim()) return;
    setSubmittingRequest(true);
    const res = await fetchApiWithStatus<{ request?: PasswordRequestItem; message?: string }>(
      "/auth/request-password-reset",
      {
        method: "POST",
        body: JSON.stringify({
          reason: resetReason.trim(),
          requested_password: requestedPassword.trim() || null,
        }),
      }
    );
    setSubmittingRequest(false);

    if (res.ok && res.data?.request) {
      setMyRequests((prev) => [res.data!.request!, ...prev]);
      setResetReason("");
      setRequestedPassword("");
      notifyIsland({
        status: "success",
        title: "Permintaan Terkirim",
        message: "Permintaan ganti password telah dikirim ke Admin Dinas Kesehatan",
        important: true,
      });
    }
  };

  return (
    <AuthGuard>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
              Akun &amp; Keamanan Petugas
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171717] dark:text-white">
              Profil Saya &amp; Permintaan Kata Sandi
            </h1>
            <p className="text-xs sm:text-sm text-[#7a868c] dark:text-zinc-400">
              Perbarui identitas klinis Anda, ganti kata sandi secara langsung, atau ajukan reset kata sandi ke Admin Dinas Kesehatan.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/90 dark:bg-zinc-900 border border-[#b8bcb3]/70 dark:border-zinc-700 text-xs font-bold text-[#171717] dark:text-white hover:border-[#e03153] transition-all self-start"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Dashboard</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Edit Profile */}
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-6 p-6 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_18px_42px_-16px_rgba(23,23,23,0.14)] space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#b8bcb3]/40 dark:border-zinc-800 pb-3">
              <h2 className="text-sm font-bold text-[#171717] dark:text-white flex items-center gap-2">
                <User className="w-4 h-4 text-[#e03153]" />
                Identitas &amp; Unit Tugas
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#e7e9eb] text-[#171717] dark:bg-zinc-800 dark:text-zinc-200">
                {user?.role || "nakes"}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#7a868c] mb-1">Email Login</label>
                <input
                  type="email"
                  value={user?.email || ""}
                  disabled
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#e7e9eb]/60 dark:bg-zinc-800/60 border border-[#b8bcb3]/50 dark:border-zinc-700 text-[#7a868c] cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#171717] dark:text-zinc-200 mb-1">
                  Nama Lengkap &amp; Gelar*
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-[#b8bcb3]/80 dark:border-zinc-700 text-[#171717] dark:text-white focus:outline-none focus:border-[#e03153]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#171717] dark:text-zinc-200 mb-1">
                  NIK / NIP (Opsional)
                </label>
                <input
                  type="text"
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  placeholder="16 digit NIK"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-[#b8bcb3]/80 dark:border-zinc-700 text-[#171717] dark:text-white focus:outline-none focus:border-[#e03153]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#171717] dark:text-zinc-200 mb-1">
                    Jabatan
                  </label>
                  <input
                    type="text"
                    value={jabatan}
                    onChange={(e) => setJabatan(e.target.value)}
                    placeholder="Perawat Mahir / Dokter"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-[#b8bcb3]/80 dark:border-zinc-700 text-[#171717] dark:text-white focus:outline-none focus:border-[#e03153]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#171717] dark:text-zinc-200 mb-1">
                    Faskes / Instansi
                  </label>
                  <input
                    type="text"
                    value={faskes}
                    onChange={(e) => setFaskes(e.target.value)}
                    placeholder="Puskesmas Jiwan"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-[#b8bcb3]/80 dark:border-zinc-700 text-[#171717] dark:text-white focus:outline-none focus:border-[#e03153]"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 rounded-full bg-[#171717] hover:bg-[#2a2c30] text-white font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5 text-[#e03153]" />
              <span>{savingProfile ? "Menyimpan Profil..." : "Simpan Perubahan Profil"}</span>
            </button>
          </form>

          {/* Right: Change Password + Request Reset to Admin */}
          <div className="lg:col-span-6 space-y-6">
            <form
              onSubmit={handleChangePassword}
              className="p-6 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_18px_42px_-16px_rgba(23,23,23,0.14)] space-y-3.5"
            >
              <h2 className="text-sm font-bold text-[#171717] dark:text-white flex items-center gap-2 border-b border-[#b8bcb3]/40 dark:border-zinc-800 pb-3">
                <KeyRound className="w-4 h-4 text-[#e03153]" />
                Ganti Kata Sandi Langsung
              </h2>

              <div className="space-y-2.5 text-xs">
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Kata sandi saat ini"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-[#b8bcb3]/80 dark:border-zinc-700 text-[#171717] dark:text-white focus:outline-none focus:border-[#e03153]"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Kata sandi baru (min. 6)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-[#b8bcb3]/80 dark:border-zinc-700 text-[#171717] dark:text-white focus:outline-none focus:border-[#e03153]"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi baru"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-[#b8bcb3]/80 dark:border-zinc-700 text-[#171717] dark:text-white focus:outline-none focus:border-[#e03153]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="w-full py-2.5 rounded-full bg-[#e03153] hover:bg-[#c82646] text-white font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-60"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{savingPassword ? "Memperbarui..." : "Perbarui Kata Sandi"}</span>
              </button>
            </form>

            {/* Request Password Reset to Admin */}
            <form
              onSubmit={handleRequestResetToAdmin}
              className="p-6 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_18px_42px_-16px_rgba(23,23,23,0.14)] space-y-3.5"
            >
              <h2 className="text-sm font-bold text-[#171717] dark:text-white flex items-center gap-2 border-b border-[#b8bcb3]/40 dark:border-zinc-800 pb-3">
                <Send className="w-4 h-4 text-[#e03153]" />
                Ajukan Reset Password ke Admin Dinkes
              </h2>
              <p className="text-[11px] text-[#7a868c] dark:text-zinc-400">
                Jika lupa sandi lama atau butuh persetujuan Admin Dinas Kesehatan, kirim permintaan reset di sini.
              </p>

              <div className="space-y-2.5 text-xs">
                <input
                  type="text"
                  required
                  value={resetReason}
                  onChange={(e) => setResetReason(e.target.value)}
                  placeholder="Alasan permintaan (contoh: Lupa sandi lama / rotasi akun)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-[#b8bcb3]/80 dark:border-zinc-700 text-[#171717] dark:text-white focus:outline-none focus:border-[#e03153]"
                />
                <input
                  type="password"
                  minLength={6}
                  value={requestedPassword}
                  onChange={(e) => setRequestedPassword(e.target.value)}
                  placeholder="Kata sandi usulan (opsional, min. 6 karakter)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-[#b8bcb3]/80 dark:border-zinc-700 text-[#171717] dark:text-white focus:outline-none focus:border-[#e03153]"
                />
              </div>

              <button
                type="submit"
                disabled={submittingRequest}
                className="w-full py-2.5 rounded-full bg-[#e7e9eb] hover:bg-[#dfe2e5] border border-[#b8bcb3] text-[#171717] font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5 text-[#e03153]" />
                <span>{submittingRequest ? "Mengirim..." : "Kirim Permintaan ke Admin"}</span>
              </button>

              {myRequests.length > 0 && (
                <div className="pt-2 space-y-2 border-t border-[#b8bcb3]/40 dark:border-zinc-800">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7a868c]">
                    Riwayat Permintaan Anda
                  </p>
                  {myRequests.slice(0, 4).map((req) => (
                    <div
                      key={req.id}
                      className="p-2.5 rounded-xl bg-[#f5f6f7] dark:bg-zinc-800/70 flex items-center justify-between gap-2 text-[11px]"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#171717] dark:text-white truncate">{req.reason}</p>
                        {req.admin_note && (
                          <p className="text-[10px] text-[#7a868c] truncate">Catatan Admin: {req.admin_note}</p>
                        )}
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          req.status === "approved"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : req.status === "rejected"
                            ? "bg-rose-50 text-[#e03153] border border-[#e03153]/30"
                            : "bg-white text-[#7a868c] border border-[#b8bcb3]"
                        }`}
                      >
                        {req.status === "approved" ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : req.status === "rejected" ? (
                          <XCircle className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {req.status === "approved" ? "Disetujui" : req.status === "rejected" ? "Ditolak" : "Menunggu"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
