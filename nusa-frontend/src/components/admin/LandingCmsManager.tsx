"use client";

import { useEffect, useState } from "react";
import { Image as ImageIcon, LayoutTemplate, Plus, RotateCcw, Save, Trash2, Upload } from "lucide-react";
import { fetchApi, fetchApiWithStatus } from "@/lib/api";
import {
  DEFAULT_LANDING_SETTINGS,
  LandingSettings,
  resolveLandingMediaUrl,
} from "@/lib/landing";

export function LandingCmsManager() {
  const [cms, setCms] = useState<LandingSettings>(DEFAULT_LANDING_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetchApi<{ settings?: Partial<LandingSettings> }>("/landing/settings").then((res) => {
      if (res?.settings) {
        setCms((prev) => ({ ...prev, ...res.settings }));
      }
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetchApiWithStatus<{ message?: string; settings?: LandingSettings }>(
      "/admin/landing-settings",
      {
        method: "POST",
        body: JSON.stringify(cms),
      }
    );
    setSaving(false);
    if (res.ok && res.data?.settings) {
      setCms(res.data.settings);
      setNotice(res.data.message || "Konten Landing Page berhasil disimpan.");
    } else {
      setNotice(res.data?.message || "Gagal menyimpan konten Landing Page.");
    }
  };

  const handleUploadMedia = async (slot: "hero_bg" | "page_bg" | "logo", file?: File) => {
    if (!file) return;
    setUploadingSlot(slot);
    setNotice(null);
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";
    const token = typeof window !== "undefined" ? localStorage.getItem("nusa_token") : null;
    const formData = new FormData();
    formData.append("slot", slot);
    formData.append("file", file);

    try {
      const res = await fetch(`${apiBase}/admin/landing-upload`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.settings) {
        setCms((prev) => ({ ...prev, ...json.settings }));
        setNotice(json.message || "Gambar berhasil diunggah.");
      } else {
        setNotice(json?.message || "Gagal mengunggah gambar.");
      }
    } catch {
      setNotice("Gagal mengunggah gambar ke server.");
    }
    setUploadingSlot(null);
  };

  const handleResetMedia = async (slot: "hero_bg" | "page_bg" | "logo") => {
    setUploadingSlot(slot);
    setNotice(null);
    const res = await fetchApiWithStatus<{ message?: string; settings?: LandingSettings }>(
      "/admin/landing-reset-media",
      {
        method: "POST",
        body: JSON.stringify({ slot }),
      }
    );
    if (res.ok && res.data?.settings) {
      setCms((prev) => ({ ...prev, ...res.data!.settings }));
      setNotice(res.data.message || "Gambar dikembalikan ke bawaan.");
    }
    setUploadingSlot(null);
  };

  const mediaSlots: { key: "hero_bg" | "page_bg" | "logo"; label: string; url: string; fallback: string }[] = [
    { key: "hero_bg", label: "Background Hero", url: cms.hero_bg_url, fallback: "/nusa-hero-bg.jpg" },
    { key: "page_bg", label: "Background Halaman", url: cms.page_bg_url, fallback: "/nusa-bg.jpg" },
    { key: "logo", label: "Logo Brand & Header", url: cms.logo_url, fallback: "/nusa-logo.jpg" },
  ];

  return (
    <div className="p-6 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <LayoutTemplate className="w-5 h-5 text-[#e03153] dark:text-[#e03153]" />
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Manajemen Konten Landing Page v2 (Hero, 3D Simulasi CKG, Jadwal &amp; Footer)
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Kelola teks Hero, logo Dynamic Island, jadwal CKG Puskesmas, langkah simulasi 3D CKG, dan footer secara langsung.
            </p>
          </div>
        </div>
        {notice && (
          <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
            {notice}
          </span>
        )}
      </div>

      {/* Media Upload Slots */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {mediaSlots.map((slot) => {
          const preview = resolveLandingMediaUrl(slot.url, slot.fallback);
          const busy = uploadingSlot === slot.key;
          return (
            <div
              key={slot.key}
              className="p-4 rounded-xl bg-white/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#e03153]" />
                  {slot.label}
                </span>
                <button
                  type="button"
                  onClick={() => handleResetMedia(slot.key)}
                  disabled={busy}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-[#e03153] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>
              <div className="h-28 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
                <img src={preview} alt={slot.label} className="w-full h-full object-cover" />
              </div>
              <label className="w-full cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#e7e9eb]/60 hover:bg-[#e7e9eb] dark:bg-zinc-900/60 dark:hover:bg-zinc-800/60 text-[#171717] dark:text-white/90 font-bold transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>{busy ? "Mengunggah..." : "Ganti Gambar"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    handleUploadMedia(slot.key, f);
                  }}
                />
              </label>
            </div>
          );
        })}
      </div>

      {/* Text & Lists Form */}
      <form onSubmit={handleSave} className="space-y-6 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Nama Brand / Header</label>
            <input
              type="text"
              value={cms.brand_name}
              onChange={(e) => setCms({ ...cms, brand_name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Subjudul Header</label>
            <input
              type="text"
              value={cms.brand_subtitle}
              onChange={(e) => setCms({ ...cms, brand_subtitle: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Judul Footer</label>
            <input
              type="text"
              value={cms.footer_title}
              onChange={(e) => setCms({ ...cms, footer_title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Subjudul Footer</label>
            <input
              type="text"
              value={cms.footer_subtitle}
              onChange={(e) => setCms({ ...cms, footer_subtitle: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Badge Hero</label>
            <input
              type="text"
              value={cms.hero_badge}
              onChange={(e) => setCms({ ...cms, hero_badge: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Judul Utama Hero</label>
            <input
              type="text"
              value={cms.hero_title}
              onChange={(e) => setCms({ ...cms, hero_title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Highlight Judul (Crimson)</label>
            <input
              type="text"
              value={cms.hero_highlight}
              onChange={(e) => setCms({ ...cms, hero_highlight: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Deskripsi Hero</label>
          <textarea
            rows={2}
            value={cms.hero_description}
            onChange={(e) => setCms({ ...cms, hero_description: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Label Stat 1</label>
            <input
              type="text"
              value={cms.hero_stat_1_label}
              onChange={(e) => setCms({ ...cms, hero_stat_1_label: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Nilai Stat 1</label>
            <input
              type="text"
              value={cms.hero_stat_1_value}
              onChange={(e) => setCms({ ...cms, hero_stat_1_value: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Label Stat 2</label>
            <input
              type="text"
              value={cms.hero_stat_2_label}
              onChange={(e) => setCms({ ...cms, hero_stat_2_label: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Nilai Stat 2</label>
            <input
              type="text"
              value={cms.hero_stat_2_value}
              onChange={(e) => setCms({ ...cms, hero_stat_2_value: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Label Stat 3</label>
            <input
              type="text"
              value={cms.hero_stat_3_label}
              onChange={(e) => setCms({ ...cms, hero_stat_3_label: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Nilai Stat 3</label>
            <input
              type="text"
              value={cms.hero_stat_3_value}
              onChange={(e) => setCms({ ...cms, hero_stat_3_value: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
            />
          </div>
        </div>

        {/* CRUD Jadwal Layanan CKG */}
        <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-900 dark:text-white">Jadwal Layanan CKG (CRUD)</span>
            <button
              type="button"
              onClick={() =>
                setCms({
                  ...cms,
                  jadwal_items: [...cms.jadwal_items, { hari: "Hari Baru", jam: "08.00 - 15.00 WIB", kuota: "500 Peserta/Hari" }],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#e03153] hover:bg-[#c82646] text-white font-bold text-[11px] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Jadwal
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-1">
            <input
              type="text"
              placeholder="Judul Bagian Jadwal"
              value={cms.jadwal_title}
              onChange={(e) => setCms({ ...cms, jadwal_title: e.target.value })}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
            <input
              type="text"
              placeholder="Nama Puskesmas / Lokasi"
              value={cms.jadwal_subtitle}
              onChange={(e) => setCms({ ...cms, jadwal_subtitle: e.target.value })}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          {cms.jadwal_items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input
                type="text"
                value={item.hari}
                placeholder="Hari"
                onChange={(e) => {
                  const next = [...cms.jadwal_items];
                  next[idx] = { ...next[idx], hari: e.target.value };
                  setCms({ ...cms, jadwal_items: next });
                }}
                className="sm:col-span-4 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <input
                type="text"
                value={item.jam}
                placeholder="Jam"
                onChange={(e) => {
                  const next = [...cms.jadwal_items];
                  next[idx] = { ...next[idx], jam: e.target.value };
                  setCms({ ...cms, jadwal_items: next });
                }}
                className="sm:col-span-4 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
              <input
                type="text"
                value={item.kuota}
                placeholder="Kuota"
                onChange={(e) => {
                  const next = [...cms.jadwal_items];
                  next[idx] = { ...next[idx], kuota: e.target.value };
                  setCms({ ...cms, jadwal_items: next });
                }}
                className="sm:col-span-3 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={() =>
                  setCms({ ...cms, jadwal_items: cms.jadwal_items.filter((_, i) => i !== idx) })
                }
                className="sm:col-span-1 p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* CRUD Alur Layanan */}
        <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-900 dark:text-white">Alur Layanan Pasien (CRUD)</span>
            <button
              type="button"
              onClick={() =>
                setCms({
                  ...cms,
                  alur_items: [
                    ...cms.alur_items,
                    { step: String(cms.alur_items.length + 1).padStart(2, "0"), title: "Langkah Baru", desc: "Deskripsi langkah layanan" },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#e03153] hover:bg-[#c82646] text-white font-bold text-[11px] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Langkah
            </button>
          </div>
          {cms.alur_items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input
                type="text"
                value={item.step}
                placeholder="01"
                onChange={(e) => {
                  const next = [...cms.alur_items];
                  next[idx] = { ...next[idx], step: e.target.value };
                  setCms({ ...cms, alur_items: next });
                }}
                className="sm:col-span-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-center"
              />
              <input
                type="text"
                value={item.title}
                placeholder="Judul Langkah"
                onChange={(e) => {
                  const next = [...cms.alur_items];
                  next[idx] = { ...next[idx], title: e.target.value };
                  setCms({ ...cms, alur_items: next });
                }}
                className="sm:col-span-4 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <input
                type="text"
                value={item.desc}
                placeholder="Deskripsi"
                onChange={(e) => {
                  const next = [...cms.alur_items];
                  next[idx] = { ...next[idx], desc: e.target.value };
                  setCms({ ...cms, alur_items: next });
                }}
                className="sm:col-span-6 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={() => setCms({ ...cms, alur_items: cms.alur_items.filter((_, i) => i !== idx) })}
                className="sm:col-span-1 p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#e03153] hover:bg-[#c82646] disabled:opacity-60 text-white font-bold text-xs shadow-sm cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Menyimpan..." : "Simpan Konten Landing Page"}</span>
        </button>
      </form>
    </div>
  );
}
