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
  FileSpreadsheet,
  Upload,
  RefreshCw,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
} from "lucide-react";
import { AuthGuard } from "@/components/AuthGuard";
import { LandingCmsManager } from "@/components/admin/LandingCmsManager";
import { AiPromptSettingsManager } from "@/components/admin/AiPromptSettingsManager";
import { CustomSelect } from "@/components/CustomSelect";
import { fetchApi, fetchApiWithStatus } from "@/lib/api";
import { notifyIsland } from "@/lib/island";

interface PasswordRequestItem {
  id: string;
  user_id: number;
  user_name: string;
  user_email: string;
  user_role: string;
  reason: string;
  has_requested_password?: boolean;
  status: "pending" | "approved" | "rejected";
  admin_note?: string | null;
  created_at: string;
}

interface StaffUser {
  id: number;
  name: string;
  email: string;
  role: string;
  nik: string | null;
  jabatan: string | null;
  faskes: string;
}

interface AsikHistoryEntry {
  filename: string;
  sha256: string;
  group: string;
  villages_updated: number;
  source: string;
  synced_at: string;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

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
    ASIK_GDRIVE_FOLDER_URL: "",
    ASIK_WATCH_DIR: "",
    MEDGEMMA_PROVIDER: "ollama",
    MEDGEMMA_BASE_URL: "http://127.0.0.1:11434",
    MEDGEMMA_MODEL: "medgemma2",
    MEDGEMMA_API_KEY: "",
  });
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [showClientSecret, setShowClientSecret] = useState(false);
  const [showMedgemmaKey, setShowMedgemmaKey] = useState(false);
  const [editingUser, setEditingUser] = useState<{
    id: number;
    name: string;
    email: string;
    role: string;
    faskes: string;
    jabatan: string;
    password: string;
  } | null>(null);
  const [savingEnv, setSavingEnv] = useState(false);
  const [envNotice, setEnvNotice] = useState("");

  // Add user state
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"nakes" | "admin" | "kemenkes" | "dokter_paru">("nakes");
  const [newJabatan, setNewJabatan] = useState("Perawat / Bidan");
  const [newFaskes, setNewFaskes] = useState("Puskesmas Jiwan");
  const [userNotice, setUserNotice] = useState("");

  // ASIK Excel Auto-Sync state
  const [asikInboxPath, setAsikInboxPath] = useState("");
  const [asikHistory, setAsikHistory] = useState<AsikHistoryEntry[]>([]);
  const [asikBusy, setAsikBusy] = useState(false);
  const [asikNotice, setAsikNotice] = useState("");

  // Password reset requests from staff
  const [passwordRequests, setPasswordRequests] = useState<PasswordRequestItem[]>([]);
  const [resetPasswords, setResetPasswords] = useState<Record<string, string>>({});
  const [resolvingReqId, setResolvingReqId] = useState<string | null>(null);

  const loadPasswordRequests = () => {
    fetchApi<{ requests?: PasswordRequestItem[] }>("/admin/password-requests").then((res) => {
      if (res?.requests) setPasswordRequests(res.requests);
    });
  };

  const loadAsikStatus = () => {
    fetchApi<{ inbox_path: string; history: AsikHistoryEntry[] }>("/import/asik-status").then((res) => {
      if (res) {
        setAsikInboxPath(res.inbox_path);
        setAsikHistory(res.history || []);
      }
    });
  };

  const loadSettings = () => {
    fetchApi<{ env: Record<string, string>; users: StaffUser[] }>("/admin/settings").then((res) => {
      if (res?.env) setEnvForm((prev) => ({ ...prev, ...res.env }));
      if (res?.users) setUsers(res.users);
    });
  };

  useEffect(() => {
    loadSettings();
    loadAsikStatus();
    loadPasswordRequests();
  }, []);

  const handleUploadAsik = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAsikBusy(true);
    setAsikNotice("");
    const formData = new FormData();
    formData.append("file", file);
    const token = typeof window !== "undefined" ? localStorage.getItem("nusa_token") : null;
    try {
      const res = await fetch(`${API_BASE}/import/asik-excel`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setAsikNotice(
          `Berhasil import ${file.name} (${data?.result?.villages_updated ?? 0} desa diperbarui).`
        );
        loadAsikStatus();
      } else {
        setAsikNotice(data?.error || data?.message || "Gagal mengimpor file Excel.");
      }
    } catch {
      setAsikNotice("Gagal terhubung ke backend Laravel.");
    } finally {
      setAsikBusy(false);
      e.target.value = "";
    }
  };

  const handleScanAsikInbox = async () => {
    setAsikBusy(true);
    setAsikNotice("");
    const res = await fetchApiWithStatus<{
      message?: string;
      result?: { scanned_files?: number; imported_count?: number; skipped_count?: number };
    }>("/import/asik-excel", { method: "POST" });
    if (res.ok && res.data?.result) {
      const r = res.data.result;
      setAsikNotice(
        `Scan selesai: ${r.scanned_files ?? 0} file di inbox (${r.imported_count ?? 0} baru diimpor, ${r.skipped_count ?? 0} sudah pernah diproses).`
      );
      loadAsikStatus();
    } else {
      setAsikNotice("Gagal memindai folder asik_inbox.");
    }
    setAsikBusy(false);
  };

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
      notifyIsland({
        status: "success",
        title: "Pegawai Ditambahkan",
        message: `Akun ${newName} (${newRole}) berhasil dibuat`,
        important: true,
      });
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
          <div className="flex items-center gap-4">
            <img
              src="/nusa-char-nakes.jpg"
              alt="Administrator NUSA Sehati"
              className="hidden sm:block w-24 h-20 rounded-2xl object-cover border border-[#b8bcb3] dark:border-zinc-700 shadow-sm shrink-0"
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
                Administrator Dinas Kesehatan
              </p>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
                Panel Manajemen Sistem, Kredensial .env &amp; Pegawai
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Kelola langsung konfigurasi <code>.env</code> Laravel (kredensial SATUSEHAT Kemenkes, mode production/staging) dan akun tenaga kesehatan Puskesmas.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono px-3 py-2 rounded-xl bg-[#e7e9eb]/60 dark:bg-zinc-900/50 border border-slate-200 dark:border-slate-700 text-[#171717] dark:text-green-300">
            <ShieldCheck className="w-4 h-4" />
            <span>IHS Org: {envForm.SATUSEHAT_ORG_ID}</span>
          </div>
        </div>

        {/* Quick Section Jump Pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <a
            href="#users"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#171717] text-white font-bold shadow-xs hover:bg-[#2a2c30] transition-all"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#e03153]" />
            <span>Tambah Akun &amp; Role User</span>
          </a>
          <a
            href="#password-requests"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/90 dark:bg-zinc-900 border border-[#b8bcb3]/70 dark:border-zinc-700 font-bold text-[#171717] dark:text-white hover:border-[#e03153] transition-all"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#e03153]" />
            <span>Permintaan Reset Sandi ({passwordRequests.filter((r) => r.status === "pending").length})</span>
          </a>
          <a
            href="#env"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/90 dark:bg-zinc-900 border border-[#b8bcb3]/70 dark:border-zinc-700 font-bold text-[#171717] dark:text-white hover:border-[#e03153] transition-all"
          >
            <Settings className="w-3.5 h-3.5 text-[#e03153]" />
            <span>Konfigurasi .env</span>
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: .env Manager */}
          <form
            id="env"
            onSubmit={handleSaveEnv}
            className="lg:col-span-7 p-6 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 text-xs scroll-mt-24"
          >
            <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-700/60 pb-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#e03153] dark:text-[#e03153]" />
                Konfigurasi Environment (.env) &amp; SATUSEHAT API
              </h2>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#e7e9eb] text-[#171717] dark:bg-zinc-900 dark:text-green-300">
                nusa-backend/.env
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">SATUSEHAT_ENV</label>
                <CustomSelect
                  value={envForm.SATUSEHAT_ENV}
                  onChange={(val) => setEnvForm({ ...envForm, SATUSEHAT_ENV: val })}
                  options={[
                    { value: "staging", label: "staging (Sandbox)" },
                    { value: "production", label: "production (Live Kemenkes)" },
                  ]}
                />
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
                <div className="relative">
                  <input
                    type={showClientSecret ? "text" : "password"}
                    placeholder="Masukkan Client Secret resmi Puskesmas Jiwan..."
                    value={envForm.SATUSEHAT_CLIENT_SECRET}
                    onChange={(e) => setEnvForm({ ...envForm, SATUSEHAT_CLIENT_SECRET: e.target.value })}
                    className="w-full px-3 py-2 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowClientSecret((v) => !v)}
                    title={showClientSecret ? "Sembunyikan Secret" : "Lihat Secret"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showClientSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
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

              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">
                  ASIK_GDRIVE_FOLDER_URL (Auto-Sync Google Drive)
                </label>
                <input
                  type="text"
                  placeholder="https://drive.google.com/drive/folders/... (set akses: Anyone with the link)"
                  value={envForm.ASIK_GDRIVE_FOLDER_URL || ""}
                  onChange={(e) => setEnvForm({ ...envForm, ASIK_GDRIVE_FOLDER_URL: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">
                  ASIK_WATCH_DIR (Folder Lokal / Downloads / Google Drive Desktop)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: C:\Users\User\Downloads atau G:\My Drive\ASIK"
                  value={envForm.ASIK_WATCH_DIR || ""}
                  onChange={(e) => setEnvForm({ ...envForm, ASIK_WATCH_DIR: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>

              <div className="sm:col-span-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                <p className="font-bold text-[#171717] dark:text-[#e7e9eb]">
                  Konfigurasi MedGemma 2 AI (Ollama Lokal / Hugging Face / VPS)
                </p>
              </div>

              <div>
                <label className="block font-semibold mb-1">MEDGEMMA_PROVIDER</label>
                <CustomSelect
                  value={envForm.MEDGEMMA_PROVIDER || "ollama"}
                  onChange={(val) => setEnvForm({ ...envForm, MEDGEMMA_PROVIDER: val })}
                  options={[
                    { value: "ollama", label: "ollama (Lokal / VPS Ollama)" },
                    { value: "huggingface", label: "huggingface (HF Router / Inference)" },
                    { value: "openai_compatible", label: "openai_compatible (vLLM / LiteLLM VPS)" },
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">MEDGEMMA_MODEL</label>
                <input
                  type="text"
                  placeholder="medgemma-2-e4b-it atau google/medgemma-2-26B-A4B-it"
                  value={envForm.MEDGEMMA_MODEL || ""}
                  onChange={(e) => setEnvForm({ ...envForm, MEDGEMMA_MODEL: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">MEDGEMMA_BASE_URL</label>
                <input
                  type="url"
                  placeholder="http://127.0.0.1:11434 atau https://router.huggingface.co/v1"
                  value={envForm.MEDGEMMA_BASE_URL || ""}
                  onChange={(e) => setEnvForm({ ...envForm, MEDGEMMA_BASE_URL: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">MEDGEMMA_API_KEY (Kosongkan jika Ollama lokal)</label>
                <input
                  type="text"
                  placeholder="hf_... atau API key VPS"
                  value={envForm.MEDGEMMA_API_KEY || ""}
                  onChange={(e) => setEnvForm({ ...envForm, MEDGEMMA_API_KEY: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">APP_ENV</label>
                <CustomSelect
                  value={envForm.APP_ENV}
                  onChange={(val) => setEnvForm({ ...envForm, APP_ENV: val })}
                  options={[
                    { value: "local", label: "local" },
                    { value: "staging", label: "staging" },
                    { value: "production", label: "production" },
                  ]}
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">APP_DEBUG</label>
                <CustomSelect
                  value={envForm.APP_DEBUG}
                  onChange={(val) => setEnvForm({ ...envForm, APP_DEBUG: val })}
                  options={[
                    { value: "true", label: "true" },
                    { value: "false", label: "false" },
                  ]}
                />
              </div>
            </div>

            {envNotice && (
              <div className="p-3 rounded-xl bg-[#e7e9eb]/60 dark:bg-zinc-900/40 border border-green-300 text-[#171717] dark:text-green-300 flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>{envNotice}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingEnv}
              className="w-full py-3 rounded-xl bg-[#e03153] hover:bg-[#c82646] text-white font-bold flex items-center justify-center gap-2 "
            >
              <Save className="w-4 h-4 text-white/90" />
              <span>{savingEnv ? "Menyimpan .env..." : "SIMPAN KONFIGURASI .ENV"}</span>
            </button>
          </form>

          {/* Right: Add Pegawai Form */}
          <form
            id="users"
            onSubmit={handleCreateUser}
            className="lg:col-span-5 p-6 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 text-xs h-fit scroll-mt-24"
          >
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200/70 dark:border-slate-700/60 pb-3">
              <UserPlus className="w-4 h-4 text-[#e03153] dark:text-[#e03153]" />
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
                <CustomSelect
                  value={newRole}
                  onChange={(val) => setNewRole(val as "nakes" | "admin" | "kemenkes" | "dokter_paru")}
                  options={[
                    { value: "nakes", label: "Pegawai Nakes" },
                    { value: "dokter_paru", label: "Dokter Spesialis Paru" },
                    { value: "admin", label: "Admin Dinkes" },
                    { value: "kemenkes", label: "Kemenkes RI" },
                  ]}
                />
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
              <p className="text-[#e03153] dark:text-green-400 font-semibold">{userNotice}</p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#e7e9eb] hover:bg-[#d8dce0] text-[#171717] font-bold"
            >
              Tambah Pegawai
            </button>
          </form>
        </div>

        {/* Users Table */}
        <div className="p-6 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-[#e03153] dark:text-[#e03153]" />
            Daftar Akun Pegawai &amp; Administrator
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#e7e9eb]/60 dark:bg-zinc-900/60 text-[#171717] dark:text-green-200 font-semibold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-3 px-4">Nama</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Peran</th>
                  <th className="py-3 px-4">Jabatan / Faskes</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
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
                            ? "bg-[#e7e9eb] text-[#171717] dark:bg-zinc-900 dark:text-white/90"
                            : "bg-[#e7e9eb] text-[#171717] dark:bg-zinc-900 dark:text-green-300"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {u.jabatan} • {u.faskes}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingUser({
                              id: u.id,
                              name: u.name,
                              email: u.email,
                              role: u.role,
                              faskes: u.faskes || "Puskesmas Jiwan",
                              jabatan: u.jabatan || "Perawat / Bidan",
                              password: "",
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-semibold cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm(`Hapus akun ${u.name} (${u.email})?`)) return;
                            const res = await fetchApiWithStatus<{ message?: string }>(`/admin/users/${u.id}`, {
                              method: "DELETE",
                            });
                            if (res.ok) {
                              setEnvNotice(res.data?.message || "Akun pegawai dihapus.");
                              loadSettings();
                            } else {
                              setEnvNotice(res.data?.message || "Gagal menghapus akun.");
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-900 text-[11px] font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {editingUser && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetchApiWithStatus<{ message?: string }>(`/admin/users/${editingUser.id}`, {
                  method: "PUT",
                  body: JSON.stringify(editingUser),
                });
                if (res.ok) {
                  setEnvNotice(res.data?.message || "Akun pegawai diperbarui.");
                  setEditingUser(null);
                  loadSettings();
                } else {
                  setEnvNotice(res.data?.message || "Gagal memperbarui akun.");
                }
              }}
              className="mt-4 p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-900 dark:text-amber-200">
                  Edit Akun Pegawai: {editingUser.name}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-semibold cursor-pointer"
                >
                  Batal
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Nama Lengkap"
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="email"
                  required
                  placeholder="Email"
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <CustomSelect
                  value={editingUser.role}
                  onChange={(val) => setEditingUser({ ...editingUser, role: val })}
                  options={[
                    { value: "nakes", label: "Pegawai Nakes" },
                    { value: "dokter_paru", label: "Dokter Spesialis Paru" },
                    { value: "admin", label: "Admin Dinkes" },
                    { value: "kemenkes", label: "Tim Monev Kemenkes" },
                  ]}
                />
                <input
                  type="text"
                  required
                  placeholder="Faskes"
                  value={editingUser.faskes}
                  onChange={(e) => setEditingUser({ ...editingUser, faskes: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="text"
                  placeholder="Jabatan"
                  value={editingUser.jabatan}
                  onChange={(e) => setEditingUser({ ...editingUser, jabatan: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="password"
                  placeholder="Password baru (opsional)"
                  value={editingUser.password}
                  onChange={(e) => setEditingUser({ ...editingUser, password: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
              >
                Simpan Perubahan Akun
              </button>
            </form>
          )}
        </div>

        {/* Password Reset Requests from Staff (/profile) */}
        <div
          id="password-requests"
          className="p-6 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 scroll-mt-24"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#e03153]" />
                Permintaan Reset Password Pegawai
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pengajuan ganti kata sandi yang dikirim petugas/dokter melalui menu Profil (<code>/profile</code>).
              </p>
            </div>
            <button
              type="button"
              onClick={loadPasswordRequests}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-[#e03153]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Muat Ulang</span>
            </button>
          </div>

          {passwordRequests.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">
              Belum ada permintaan reset kata sandi dari pegawai.
            </p>
          ) : (
            <div className="space-y-2.5">
              {passwordRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">{req.user_name}</span>
                      <span className="font-mono text-[11px] text-slate-500">{req.user_email}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#e7e9eb] text-[#171717]">
                        {req.user_role}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          req.status === "approved"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : req.status === "rejected"
                            ? "bg-rose-50 text-[#e03153] border border-[#e03153]/30"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {req.status === "approved"
                          ? "Disetujui"
                          : req.status === "rejected"
                          ? "Ditolak"
                          : "Menunggu"}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      Alasan: <strong>{req.reason}</strong>
                      {req.has_requested_password && " • Pegawai melampirkan sandi usulan"}
                    </p>
                  </div>

                  {req.status === "pending" && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <input
                        type="password"
                        minLength={6}
                        placeholder={
                          req.has_requested_password ? "Opsional: timpa sandi baru" : "Isi sandi baru (min 6)"
                        }
                        value={resetPasswords[req.id] || ""}
                        onChange={(e) =>
                          setResetPasswords((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                      <button
                        type="button"
                        disabled={resolvingReqId === req.id}
                        onClick={async () => {
                          setResolvingReqId(req.id);
                          const res = await fetchApiWithStatus<{ message?: string }>(
                            `/admin/password-requests/${req.id}/resolve`,
                            {
                              method: "POST",
                              body: JSON.stringify({
                                action: "approve",
                                new_password: resetPasswords[req.id]?.trim() || null,
                                admin_note: "Disetujui Admin Dinkes",
                              }),
                            }
                          );
                          setResolvingReqId(null);
                          if (res.ok) {
                            notifyIsland({
                              status: "success",
                              title: "Password Direset",
                              message: `Kata sandi ${req.user_name.split(",")[0]} berhasil direset`,
                              important: true,
                            });
                            loadPasswordRequests();
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#171717] hover:bg-[#2a2c30] text-white font-bold cursor-pointer disabled:opacity-60"
                      >
                        Setujui &amp; Reset
                      </button>
                      <button
                        type="button"
                        disabled={resolvingReqId === req.id}
                        onClick={async () => {
                          setResolvingReqId(req.id);
                          const res = await fetchApiWithStatus<{ message?: string }>(
                            `/admin/password-requests/${req.id}/resolve`,
                            {
                              method: "POST",
                              body: JSON.stringify({
                                action: "reject",
                                admin_note: "Ditolak oleh Admin Dinkes",
                              }),
                            }
                          );
                          setResolvingReqId(null);
                          if (res.ok) {
                            notifyIsland({
                              status: "info",
                              title: "Permintaan Ditolak",
                              message: `Permintaan reset ${req.user_name.split(",")[0]} ditolak`,
                            });
                            loadPasswordRequests();
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#e03153] font-bold border border-[#e03153]/30 cursor-pointer disabled:opacity-60"
                      >
                        Tolak
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Auto-Sync Excel SehatIndonesiaku (ASIK) */}
        <div className="p-6 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#e03153] dark:text-[#e03153]" />
                Auto-Sync Excel SehatIndonesiaku (ASIK)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Folder pantau otomatis (Scheduler 5 menit):{" "}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px]">
                  {asikInboxPath || "nusa-backend/storage/app/asik_inbox"}
                </code>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#e03153] hover:bg-[#c82646] active:scale-95 text-white text-xs font-bold transition-all shadow-sm">
                <Upload className="w-3.5 h-3.5" />
                <span>{asikBusy ? "Memproses..." : "Upload .xlsx ASIK"}</span>
                <input
                  type="file"
                  accept=".xlsx"
                  onChange={handleUploadAsik}
                  disabled={asikBusy}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={handleScanAsikInbox}
                disabled={asikBusy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full liquid-glass hover:bg-[#e7e9eb]/70 dark:hover:bg-slate-800 active:scale-95 text-xs font-semibold transition-all"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#e03153] ${asikBusy ? "animate-spin" : ""}`} />
                <span>Scan Folder Inbox</span>
              </button>
            </div>
          </div>

          {asikNotice && (
            <p className="text-xs font-semibold text-[#171717] dark:text-[#e7e9eb] bg-[#e7e9eb]/60 dark:bg-zinc-900/40 border border-[#b8bcb3] dark:border-zinc-700 px-3.5 py-2.5 rounded-xl">
              {asikNotice}
            </p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#e7e9eb]/60 dark:bg-zinc-900/60 text-[#171717] dark:text-white/90 font-semibold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-2.5 px-4">File Excel</th>
                  <th className="py-2.5 px-4">Kelompok</th>
                  <th className="py-2.5 px-4">Desa Diperbarui</th>
                  <th className="py-2.5 px-4">Sumber</th>
                  <th className="py-2.5 px-4">SHA-256</th>
                  <th className="py-2.5 px-4">Waktu Sync</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                {asikHistory.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-4 px-4 text-center text-slate-500">
                      Belum ada riwayat sinkronisasi Excel ASIK. Upload `.xlsx` atau taruh file ke folder inbox.
                    </td>
                  </tr>
                ) : (
                  asikHistory.map((item, idx) => (
                    <tr key={`${item.sha256}-${idx}`}>
                      <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-white">{item.filename}</td>
                      <td className="py-2.5 px-4 uppercase font-mono text-[11px]">{item.group}</td>
                      <td className="py-2.5 px-4 font-mono">{item.villages_updated} Desa</td>
                      <td className="py-2.5 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-[#e7e9eb] text-[#171717] dark:bg-zinc-900 dark:text-[#e7e9eb] text-[10px] font-bold">
                          {item.source}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[10px] text-slate-500">
                        {item.sha256?.slice(0, 12)}...
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500">{item.synced_at}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <AiPromptSettingsManager />

        <LandingCmsManager />
      </div>
    </AuthGuard>
  );
}
