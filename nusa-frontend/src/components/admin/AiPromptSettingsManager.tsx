"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import { fetchApi, fetchApiWithStatus } from "@/lib/api";
import { notifyIsland } from "@/lib/island";

interface AiPromptItem {
  id: string;
  title: string;
  category: "tbc_scan" | "tbc_opinion" | "tbc_patient";
  medical_reference: string;
  system_prompt: string;
  is_active: boolean;
  updated_by?: string;
  updated_at?: string;
}

const CATEGORY_LABELS: Record<AiPromptItem["category"], string> = {
  tbc_scan: "Scan Foto Toraks TBC",
  tbc_opinion: "Opini Klinis & Ringkasan",
  tbc_patient: "Edukasi Pasien Awam",
};

export function AiPromptSettingsManager() {
  const [prompts, setPrompts] = useState<AiPromptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<AiPromptItem["category"]>("tbc_scan");
  const [medicalReference, setMedicalReference] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [isActive, setIsActive] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadPrompts = async () => {
    setLoading(true);
    const res = await fetchApi<{ data?: AiPromptItem[] }>("/ai-prompts");
    if (res?.data) {
      setPrompts(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadPrompts();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setCategory("tbc_scan");
    setMedicalReference("");
    setSystemPrompt("");
    setIsActive(false);
    setErrorMsg("");
  };

  const handleEdit = (item: AiPromptItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setMedicalReference(item.medical_reference || "");
    setSystemPrompt(item.system_prompt);
    setIsActive(item.is_active);
    setNotice("");
    setErrorMsg("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setNotice("");
    if (title.trim().length < 3) {
      setErrorMsg("Judul template prompting minimal 3 karakter.");
      return;
    }
    if (systemPrompt.trim().length < 20) {
      setErrorMsg("Isi arahan medis / prompt minimal 20 karakter.");
      return;
    }
    setSaving(true);
    const payload = {
      title: title.trim(),
      category,
      medical_reference: medicalReference.trim(),
      system_prompt: systemPrompt.trim(),
      is_active: isActive,
    };
    const path = editingId ? `/ai-prompts/${editingId}` : "/ai-prompts";
    const method = editingId ? "PUT" : "POST";
    const res = await fetchApiWithStatus<{ message?: string }>(path, {
      method,
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (!res.ok) {
      setErrorMsg(res.data?.message || "Gagal menyimpan template prompting medis.");
      return;
    }
    const msg = res.data?.message || "Template prompting berhasil disimpan.";
    setNotice(msg);
    notifyIsland({ status: "success", title: "Prompting AI TBC", message: msg });
    resetForm();
    await loadPrompts();
  };

  const handleActivate = async (id: string) => {
    setBusyId(id);
    setErrorMsg("");
    const res = await fetchApiWithStatus<{ message?: string }>(`/ai-prompts/${id}/activate`, {
      method: "POST",
    });
    setBusyId(null);
    if (!res.ok) {
      setErrorMsg(res.data?.message || "Gagal mengaktifkan template.");
      return;
    }
    const msg = res.data?.message || "Template aktif diperbarui.";
    setNotice(msg);
    notifyIsland({ status: "success", title: "Prompting AI TBC", message: msg });
    await loadPrompts();
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setErrorMsg("");
    const res = await fetchApiWithStatus<{ message?: string }>(`/ai-prompts/${id}`, {
      method: "DELETE",
    });
    setBusyId(null);
    if (!res.ok) {
      setErrorMsg(res.data?.message || "Gagal menghapus template.");
      return;
    }
    const msg = res.data?.message || "Template berhasil dihapus.";
    setNotice(msg);
    notifyIsland({ status: "info", title: "Prompting AI TBC", message: msg });
    if (editingId === id) resetForm();
    await loadPrompts();
  };

  return (
    <div className="p-6 rounded-3xl liquid-glass border border-slate-200/80 dark:border-zinc-800 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-slate-200/70 dark:border-zinc-800 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#e03153]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Khusus Admin, Nakes &amp; Dokter Paru</span>
          </div>
          <h2 className="text-lg font-bold text-[#171717] dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#e03153]" />
            Pengaturan Prompting &amp; Standar Medis Output TBC (CRUD)
          </h2>
          <p className="text-xs text-slate-600 dark:text-zinc-300 max-w-3xl">
            Atur arahan output dan dasar hukum/pedoman medis yang dibaca sistem saat memeriksa foto rontgen TBC.
            Pengguna publik tidak dapat mengubah prompt ini sehingga keluaran tetap tertata dan sesuai standar medis.
          </p>
        </div>
        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-zinc-700 text-xs font-bold text-slate-700 dark:text-zinc-200 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Batal Edit
          </button>
        )}
      </div>

      {/* Form Tambah / Edit Prompt */}
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
        <div className="lg:col-span-6 space-y-3">
          <div>
            <label className="block font-bold text-slate-700 dark:text-zinc-200 mb-1">
              Judul Template Prompting*
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Standar Pedoman TBC Kemenkes RI & TCM GeneXpert"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-zinc-200 mb-1">
              Kategori Penggunaan*
            </label>
            <CustomSelect
              value={category}
              onChange={(val) => setCategory(val as AiPromptItem["category"])}
              options={[
                { value: "tbc_scan", label: "Scan Foto Toraks TBC" },
                { value: "tbc_opinion", label: "Opini Klinis & Ringkasan" },
                { value: "tbc_patient", label: "Edukasi Pasien Awam" },
              ]}
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-zinc-200 mb-1 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#e03153]" />
              <span>Dasar Hukum / Pedoman / Tolok Ukur Medis</span>
            </label>
            <input
              type="text"
              value={medicalReference}
              onChange={(e) => setMedicalReference(e.target.value)}
              placeholder="Contoh: Permenkes No. 67/2016, PNPK TBC Kemenkes RI, WHO 2021"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-900 dark:text-white"
            />
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#e03153]"
            />
            <span className="font-semibold text-slate-700 dark:text-zinc-200">
              Langsung jadikan prompt aktif untuk output TBC
            </span>
          </label>
        </div>

        <div className="lg:col-span-6 flex flex-col space-y-2">
          <label className="block font-bold text-slate-700 dark:text-zinc-200">
            Isi Arahan Prompt Medis (Yang Dibaca Sistem)*
          </label>
          <textarea
            required
            rows={7}
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            placeholder="Tuliskan aturan keluaran medis yang wajib diikuti (bahasa, struktur poin, rujukan pemeriksaan dahak TCM, batasan disclaimer, dll.)..."
            className="w-full flex-1 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-900 dark:text-white leading-relaxed resize-y"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#e03153] hover:bg-[#c82646] disabled:opacity-60 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            {editingId ? <CheckCircle2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>
              {saving
                ? "Menyimpan..."
                : editingId
                  ? "Simpan Perubahan Prompt"
                  : "Tambah Template Prompt Medis"}
            </span>
          </button>
        </div>
      </form>

      {errorMsg && (
        <p className="text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 rounded-xl">
          {errorMsg}
        </p>
      )}
      {notice && (
        <p className="text-xs font-semibold text-[#171717] dark:text-[#e7e9eb] bg-[#e7e9eb]/70 dark:bg-zinc-900/60 border border-[#b8bcb3] dark:border-zinc-700 px-3.5 py-2.5 rounded-xl">
          {notice}
        </p>
      )}

      {/* Daftar Template Prompt */}
      <div className="space-y-3">
        {loading ? (
          <p className="text-xs text-slate-500 py-4 text-center">Memuat daftar prompting medis...</p>
        ) : prompts.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">Belum ada template prompting.</p>
        ) : (
          prompts.map((item) => (
            <div
              key={item.id}
              className={`p-4 rounded-2xl border transition-all space-y-2 ${
                item.is_active
                  ? "border-[#e03153]/60 bg-rose-50/45 dark:bg-rose-950/20"
                  : "border-slate-200/80 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/50"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#171717] dark:text-white">{item.title}</span>
                    {item.is_active && (
                      <span className="px-2 py-0.5 rounded-full bg-[#e03153] text-white text-[10px] font-bold">
                        AKTIF
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 text-[10px] font-semibold">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                  </div>
                  {item.medical_reference && (
                    <p className="text-[11px] text-slate-600 dark:text-zinc-400">
                      <strong>Rujukan / Dasar Medis:</strong> {item.medical_reference}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {!item.is_active && (
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleActivate(item.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#171717] hover:bg-[#2a2c30] text-white text-[11px] font-bold disabled:opacity-50 cursor-pointer"
                    >
                      Aktifkan
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 text-[11px] font-semibold text-slate-700 dark:text-zinc-200 hover:border-[#e03153] cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" /> Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId === item.id || prompts.length <= 1}
                    onClick={() => handleDelete(item.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Hapus
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-slate-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                {item.system_prompt}
              </p>

              <p className="text-[10px] text-slate-500 dark:text-zinc-400">
                Terakhir diperbarui oleh <strong>{item.updated_by || "Admin/Nakes"}</strong>
                {item.updated_at ? ` • ${item.updated_at.slice(0, 16).replace("T", " ")}` : ""}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
