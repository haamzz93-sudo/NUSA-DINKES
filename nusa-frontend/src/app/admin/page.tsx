"use client";

import { useEffect, useState } from "react";
import {
  Settings,
  KeyRound,
  Save,
  Users,
  UserPlus,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { AuthGuard } from "@/components/AuthGuard";
import { fetchApi, fetchApiWithStatus } from "@/lib/api";

interface StaffUser {
  id: number;
  name: string;
  email: string;
  role: string;
  nik: string | null;
  jabatan: string | null;
  faskes: string;
}

export default function AdminPanelPage() {
  const [envForm, setEnvForm] = useState<Record<string, string>>({
    APP_NAME: "Laravel",
    APP_ENV: "local",
    APP_DEBUG: "true",
    SATUSEHAT_ENV: "staging",
    SATUSEHAT_ORG_ID: "1000122846",
    SATUSEHAT_AUTH_URL: "https://api-satusehat.kemkes.go.id/oauth2/v1",
    SATUSEHAT_FHIR_URL: "https://api-satusehat.kemkes.go.id/fhir-r4/v1",
    SATUSEHAT_CLIENT_ID: "",
    SATUSEHAT_CLIENT_SECRET: "",
  });
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [savingEnv, setSavingEnv] = useState(false);
  const [envNotice, setEnvNotice] = useState("");

  // Add user state
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"nakes" | "admin" | "kemenkes">("nakes");
  const [newJabatan, setNewJabatan] = useState("Perawat / Bidan");
  const [newFaskes, setNewFaskes] = useState("Puskesmas Jiwan");
  const [userNotice, setUserNotice] = useState("");

  const loadSettings = () => {
    fetchApi<{ env: Record<string, string>; users: StaffUser[] }>("/admin/settings").then((res) => {
      if (res?.env) setEnvForm((prev) => ({ ...prev, ...res.env }));
      if (res?.users) setUsers(res.users);
    });
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSaveEnv = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEnv(true);
    setEnvNotice("");
    const res = await fetchApiWithStatus<{ message: string }>("/admin/settings", {
      method: "POST",
      body: JSON.stringify(envForm),
    });
    setSavingEnv(false);
    setEnvNotice(res.data?.message || (res.ok ? "Konfigurasi .env tersimpan." : "Gagal menyimpan .env."));
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserNotice("");
    const res = await fetchApiWithStatus<{ message: string }>("/admin/users", {
      method: "POST",
      body: JSON.stringify({
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
        jabatan: newJabatan,
        faskes: newFaskes,
      }),
    });
    if (res.ok) {
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setUserNotice("Akun pegawai berhasil ditambahkan.");
      loadSettings();
    } else {
      setUserNotice(res.data?.message || "Gagal menambahkan akun.");
    }
  };

  return (
    <AuthGuard requiredRole="admin">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Admin Header */}
        <div className="p-6 rounded-2xl liquid-glass border-l-4 border-l-yellow-400 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200">
              Administrator Dinas Kesehatan
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
              Panel Manajemen Sistem, Kredensial .env &amp; Pegawai
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Kelola langsung konfigurasi <code>.env</code> Laravel (kredensial SATUSEHAT Kemenkes, mode production/staging) dan akun tenaga kesehatan Puskesmas.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono px-3 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-slate-200 dark:border-slate-700 text-sky-800 dark:text-green-300">
            <ShieldCheck className="w-4 h-4" />
            <span>IHS Org: {envForm.SATUSEHAT_ORG_ID}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: .env Manager */}
          <form
            onSubmit={handleSaveEnv}
            className="lg:col-span-7 p-6 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-700/60 pb-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-sky-600 dark:text-sky-500" />
                Konfigurasi Environment (.env) &amp; SATUSEHAT API
              </h2>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-green-300">
                nusa-backend/.env
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">SATUSEHAT_ENV</label>
                <select
                  value={envForm.SATUSEHAT_ENV}
                  onChange={(e) => setEnvForm({ ...envForm, SATUSEHAT_ENV: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="staging">staging (Sandbox)</option>
                  <option value="production">production (Live Kemenkes)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">SATUSEHAT_ORG_ID (IHS)</label>
                <input
                  type="text"
                  value={envForm.SATUSEHAT_ORG_ID}
                  onChange={(e) => setEnvForm({ ...envForm, SATUSEHAT_ORG_ID: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">SATUSEHAT_CLIENT_ID</label>
                <input
                  type="text"
                  placeholder="Masukkan Client ID resmi Puskesmas Jiwan..."
                  value={envForm.SATUSEHAT_CLIENT_ID}
                  onChange={(e) => setEnvForm({ ...envForm, SATUSEHAT_CLIENT_ID: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1 flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-yellow-600" />
                  <span>SATUSEHAT_CLIENT_SECRET</span>
                </label>
                <input
                  type="text"
                  placeholder="Masukkan Client Secret resmi Puskesmas Jiwan..."
                  value={envForm.SATUSEHAT_CLIENT_SECRET}
                  onChange={(e) => setEnvForm({ ...envForm, SATUSEHAT_CLIENT_SECRET: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">SATUSEHAT_AUTH_URL</label>
                <input
                  type="url"
                  value={envForm.SATUSEHAT_AUTH_URL}
                  onChange={(e) => setEnvForm({ ...envForm, SATUSEHAT_AUTH_URL: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">SATUSEHAT_FHIR_URL</label>
                <input
                  type="url"
                  value={envForm.SATUSEHAT_FHIR_URL}
                  onChange={(e) => setEnvForm({ ...envForm, SATUSEHAT_FHIR_URL: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">APP_ENV</label>
                <select
                  value={envForm.APP_ENV}
                  onChange={(e) => setEnvForm({ ...envForm, APP_ENV: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="local">local</option>
                  <option value="staging">staging</option>
                  <option value="production">production</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">APP_DEBUG</label>
                <select
                  value={envForm.APP_DEBUG}
                  onChange={(e) => setEnvForm({ ...envForm, APP_DEBUG: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="true">true</option>
                  <option value="false">false</option>
                </select>
              </div>
            </div>

            {envNotice && (
              <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-green-300 text-sky-800 dark:text-green-300 flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>{envNotice}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingEnv}
              className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold flex items-center justify-center gap-2 "
            >
              <Save className="w-4 h-4 text-sky-200" />
              <span>{savingEnv ? "Menyimpan .env..." : "SIMPAN KONFIGURASI .ENV"}</span>
            </button>
          </form>

          {/* Right: Add Pegawai Form */}
          <form
            onSubmit={handleCreateUser}
            className="lg:col-span-5 p-6 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 text-xs h-fit"
          >
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200/70 dark:border-slate-700/60 pb-3">
              <UserPlus className="w-4 h-4 text-sky-600 dark:text-sky-500" />
              Tambah Akun Pegawai Kesehatan
            </h2>

            <div>
              <label className="block font-semibold mb-1">Nama Lengkap &amp; Gelar*</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Email Login*</label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Kata Sandi Awal*</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">Peran</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as "nakes" | "admin" | "kemenkes")}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="nakes">Pegawai Nakes</option>
                  <option value="admin">Admin Dinkes</option>
                  <option value="kemenkes">Kemenkes RI</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Faskes</label>
                <input
                  type="text"
                  value={newFaskes}
                  onChange={(e) => setNewFaskes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Jabatan</label>
              <input
                type="text"
                value={newJabatan}
                onChange={(e) => setNewJabatan(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>

            {userNotice && (
              <p className="text-sky-600 dark:text-green-400 font-semibold">{userNotice}</p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-bold"
            >
              Tambah Pegawai
            </button>
          </form>
        </div>

        {/* Users Table */}
        <div className="p-6 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-sky-600 dark:text-sky-500" />
            Daftar Akun Pegawai &amp; Administrator
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-green-200 font-semibold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-3 px-4">Nama</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Peran</th>
                  <th className="py-3 px-4">Jabatan / Faskes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-green-100 dark:divide-green-900/50">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{u.name}</td>
                    <td className="py-3 px-4 font-mono">{u.email}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.role === "admin"
                            ? "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200"
                            : "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-green-300"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {u.jabatan} • {u.faskes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
