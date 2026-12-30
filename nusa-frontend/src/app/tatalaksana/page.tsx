"use client";

import { AuthGuard } from "@/components/AuthGuard";
import { CustomSelect } from "@/components/CustomSelect";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  FileText,
  Search,
  AlertTriangle,
  CheckCircle2,
  Scan,
  Filter,
  Clock,
  FileSpreadsheet,
  Users,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { fetchApi } from "@/lib/api";

interface QueueItem {
  id: number;
  nik: string;
  name: string;
  birth_date: string | null;
  gender: string;
  village_name: string;
  last_service_date: string | null;
  exam_result: string;
  cluster: string;
  status: "belum" | "selesai";
}

interface CategoryStat {
  exam_result: string;
  total: number;
}

interface TatalaksanaSummary {
  total_all: number;
  total_belum: number;
  total_selesai: number;
  nik_unknown: number;
  nik_known: number;
  latest_service_date?: string | null;
}

interface PaginationInfo {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

interface AgregatRow {
  id: number;
  village_name: string;
  period: string;
  year: number;
  total_screened: number;
  dewasa_screened_dm: number;
  dewasa_dm_cases: number;
  dewasa_dm_history: number;
  dewasa_screened_ht: number;
  dewasa_ht_cases: number;
  lansia_screened_dm: number;
  lansia_dm_cases: number;
  lansia_dm_history: number;
  lansia_screened_ht: number;
  lansia_ht_cases: number;
  total_dm_cases: number;
  total_ht_cases: number;
  updated_at: string | null;
}

interface AgregatTotals {
  villages_count: number;
  total_screened: number;
  total_dm_cases: number;
  total_ht_cases: number;
  dewasa_dm_cases: number;
  dewasa_ht_cases: number;
  lansia_dm_cases: number;
  lansia_ht_cases: number;
}

interface ExcelSource {
  filename: string;
  sha256: string;
  group: string;
  villages_updated: number;
  synced_at: string;
}

export default function TatalaksanaPage() {
  const [activeTab, setActiveTab] = useState<"individu" | "agregat">("individu");

  // Tab 1: Data Individu Tatalaksana (Real SQLite)
  const [items, setItems] = useState<QueueItem[]>([]);
  const [summary, setSummary] = useState<TatalaksanaSummary>({
    total_all: 0,
    total_belum: 0,
    total_selesai: 0,
    nik_unknown: 0,
    nik_known: 0,
  });
  const [categories, setCategories] = useState<CategoryStat[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    current_page: 1,
    last_page: 1,
    per_page: 50,
    total: 0,
  });
  const [loadingIndividu, setLoadingIndividu] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | "belum" | "selesai">("all");
  const [examFilter, setExamFilter] = useState<string>("semua");
  const [nikFilter, setNikFilter] = useState<"all" | "has_nik" | "unknown_nik">("all");
  const [dateRange, setDateRange] = useState<"all" | "today" | "7d" | "30d">("all");
  const [serviceDate, setServiceDate] = useState<string>("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Tab 2: Data Agregat Excel CKG (Real SQLite from Excel)
  const [agregatRows, setAgregatRows] = useState<AgregatRow[]>([]);
  const [agregatTotals, setAgregatTotals] = useState<AgregatTotals>({
    villages_count: 0,
    total_screened: 0,
    total_dm_cases: 0,
    total_ht_cases: 0,
    dewasa_dm_cases: 0,
    dewasa_ht_cases: 0,
    lansia_dm_cases: 0,
    lansia_ht_cases: 0,
  });
  const [excelSources, setExcelSources] = useState<ExcelSource[]>([]);
  const [loadingAgregat, setLoadingAgregat] = useState(true);
  const [villageFilter, setVillageFilter] = useState<string>("semua");
  const [klasterFilter, setKlasterFilter] = useState<"semua" | "dewasa" | "lansia">("semua");
  const [diseaseFilter, setDiseaseFilter] = useState<"semua" | "dm" | "ht">("semua");
  const [agregatSearch, setAgregatSearch] = useState("");

  const loadIndividu = useCallback(async () => {
    setLoadingIndividu(true);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("per_page", "50");
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (examFilter !== "semua") params.set("exam_result", examFilter);
    if (nikFilter !== "all") params.set("nik_status", nikFilter);
    if (serviceDate) {
      params.set("service_date", serviceDate);
    } else if (dateRange !== "all") {
      params.set("date_range", dateRange);
    }
    if (search.trim()) params.set("search", search.trim());

    const res = await fetchApi<{
      summary?: TatalaksanaSummary;
      categories?: CategoryStat[];
      pagination?: PaginationInfo;
      data?: QueueItem[];
    }>(`/tatalaksana?${params.toString()}`);

    if (res) {
      setItems(res.data || []);
      if (res.summary) setSummary(res.summary);
      if (res.categories) setCategories(res.categories);
      if (res.pagination) setPagination(res.pagination);
    }
    setLoadingIndividu(false);
  }, [page, statusFilter, examFilter, nikFilter, dateRange, serviceDate, search]);

  const loadAgregat = useCallback(async () => {
    setLoadingAgregat(true);
    const params = new URLSearchParams();
    if (villageFilter !== "semua") params.set("village", villageFilter);
    if (agregatSearch.trim()) params.set("search", agregatSearch.trim());

    const res = await fetchApi<{
      totals?: AgregatTotals;
      excel_sources?: ExcelSource[];
      data?: AgregatRow[];
    }>(`/tatalaksana/agregat?${params.toString()}`);

    if (res) {
      setAgregatRows(res.data || []);
      if (res.totals) setAgregatTotals(res.totals);
      if (res.excel_sources) setExcelSources(res.excel_sources);
    }
    setLoadingAgregat(false);
  }, [villageFilter, agregatSearch]);

  useEffect(() => {
    loadIndividu();
  }, [loadIndividu]);

  useEffect(() => {
    loadAgregat();
  }, [loadAgregat]);

  const allVillageNames = Array.from(
    new Set(agregatRows.map((r) => r.village_name))
  ).sort();

  return (
    <AuthGuard>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153] mb-1">
              Database Real • ASIK Puskesmas Jiwan
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Data Tatalaksana Individu &amp; Agregat Excel CKG
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Menampilkan data asli hasil tarikan Agen ASIK &amp; Excel SehatIndonesiaku untuk Admin Dinkes dan Petugas Nakes (tanpa data dummy).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => (activeTab === "individu" ? loadIndividu() : loadAgregat())}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full backdrop-blur-xl bg-white/80 dark:bg-zinc-900/80 border border-[#b8bcb3]/70 dark:border-zinc-700 hover:border-[#e03153] text-xs font-bold text-[#171717] dark:text-white transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#7a868c]" />
              <span>Muat Ulang</span>
            </button>
            <Link
              href="/ocr"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#e03153] hover:bg-[#c82646] text-white font-bold text-xs transition-all shadow-sm"
            >
              <Scan className="w-4 h-4" />
              <span>Verifikasi KTP Pasien Datang</span>
            </Link>
          </div>
        </div>

        {/* Liquid Glass Segmented Mode Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl backdrop-blur-xl bg-white/70 dark:bg-zinc-900/70 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)] w-fit">
          <button
            type="button"
            onClick={() => setActiveTab("individu")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "individu"
                ? "bg-[#171717] text-white shadow-sm dark:bg-white dark:text-[#171717]"
                : "text-[#7a868c] hover:text-[#171717] dark:text-zinc-400 dark:hover:text-white"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Data Individu ({summary.total_all.toLocaleString("id-ID")})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("agregat")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "agregat"
                ? "bg-[#171717] text-white shadow-sm dark:bg-white dark:text-[#171717]"
                : "text-[#7a868c] hover:text-[#171717] dark:text-zinc-400 dark:hover:text-white"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Agregat Excel CKG ({agregatTotals.villages_count} Desa)</span>
          </button>
        </div>

        {activeTab === "individu" ? (
          <>
            {/* Summary Cards (100% Real DB Counts) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_14px_34px_-16px_rgba(23,23,23,0.12)] flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#7a868c] dark:text-zinc-400">Total Pasien Tatalaksana DB</p>
                  <p className="text-2xl font-extrabold font-mono text-[#171717] dark:text-white mt-1 tabular-nums">
                    {summary.total_all.toLocaleString("id-ID")}
                  </p>
                </div>
                <FileText className="w-7 h-7 text-[#e03153]/45" />
              </div>

              <div className="p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Belum Pencatatan Tatalaksana</p>
                  <p className="text-2xl font-extrabold font-mono text-rose-600 dark:text-rose-400 mt-1">
                    {summary.total_belum.toLocaleString("id-ID")}
                  </p>
                </div>
                <Clock className="w-7 h-7 text-rose-500/40" />
              </div>

              <div className="p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">NIK Terisi / Belum Diketahui</p>
                  <p className="text-xl font-extrabold font-mono text-amber-600 dark:text-amber-400 mt-1">
                    {summary.nik_known.toLocaleString("id-ID")} / {summary.nik_unknown.toLocaleString("id-ID")}
                  </p>
                </div>
                <AlertTriangle className="w-7 h-7 text-amber-500/40" />
              </div>

              <div className="p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Selesai Tatalaksana</p>
                  <p className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                    {summary.total_selesai.toLocaleString("id-ID")}
                  </p>
                </div>
                <CheckCircle2 className="w-7 h-7 text-emerald-500/40" />
              </div>
            </div>

            {/* Filters & Table */}
            <div className="p-6 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Filter className="w-4 h-4 text-slate-400" />
                  {(["all", "belum", "selesai"] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => {
                        setStatusFilter(st);
                        setPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                        statusFilter === st
                          ? "bg-[#e03153] text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                      }`}
                    >
                      {st === "all" ? "Semua Status" : st === "belum" ? "Belum Tatalaksana" : "Selesai"}
                    </button>
                  ))}

                  <CustomSelect
                    value={examFilter}
                    onChange={(val) => {
                      setExamFilter(val);
                      setPage(1);
                    }}
                    className="min-w-[240px] text-xs"
                    options={[
                      { value: "semua", label: `Semua Penyakit / Skrining (${categories.length})` },
                      ...categories.map((cat) => ({
                        value: cat.exam_result,
                        label: `${cat.exam_result} (${cat.total})`,
                      })),
                    ]}
                  />

                  <CustomSelect
                    value={nikFilter}
                    onChange={(val) => {
                      setNikFilter(val as "all" | "has_nik" | "unknown_nik");
                      setPage(1);
                    }}
                    className="min-w-[170px] text-xs"
                    options={[
                      { value: "all", label: "Semua NIK" },
                      { value: "has_nik", label: "Hanya Yang Ada NIK" },
                      { value: "unknown_nik", label: "NIK Belum Diketahui" },
                    ]}
                  />

                  <CustomSelect
                    value={dateRange}
                    onChange={(val) => {
                      setDateRange(val as "all" | "today" | "7d" | "30d");
                      setServiceDate("");
                      setPage(1);
                    }}
                    className="min-w-[175px] text-xs"
                    options={[
                      { value: "all", label: "Semua Tanggal (Terbaru)" },
                      { value: "today", label: "Hari Ini" },
                      { value: "7d", label: "7 Hari Terakhir" },
                      { value: "30d", label: "30 Hari Terakhir" },
                    ]}
                  />

                  <input
                    type="date"
                    value={serviceDate}
                    onChange={(e) => {
                      setServiceDate(e.target.value);
                      setPage(1);
                    }}
                    title="Filter tanggal layanan spesifik"
                    className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#e03153]"
                  />

                  {summary.latest_service_date && (
                    <span className="px-2.5 py-1 rounded-full bg-[#e03153]/10 text-[#e03153] text-[10px] font-bold font-mono">
                      Terbaru: {summary.latest_service_date}
                    </span>
                  )}
                </div>

                <div className="relative w-full lg:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari nama, NIK, atau penyakit..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#e03153]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-4">NIK</th>
                      <th className="py-3 px-4">Nama Pasien</th>
                      <th className="py-3 px-4">Domisili Desa</th>
                      <th className="py-3 px-4">Layanan Terakhir (Terbaru ↑)</th>
                      <th className="py-3 px-4">Hasil Pemeriksaan / Penyakit</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                    {loadingIndividu ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">
                          Memuat data pasien real dari database...
                        </td>
                      </tr>
                    ) : items.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">
                          Tidak ada data yang cocok dengan filter saat ini.
                        </td>
                      </tr>
                    ) : (
                      items.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 px-4 font-mono">
                            {item.nik === "Belum diketahui" ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                Belum diketahui
                              </span>
                            ) : (
                              <span className="text-slate-700 dark:text-slate-300">{item.nik}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                            {item.name}
                            <span className="block text-[10px] font-normal text-slate-500">
                              {item.gender} • {item.birth_date?.split("T")[0] || "-"}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-700 dark:text-slate-300">Desa {item.village_name}</td>
                          <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                            {item.last_service_date?.split("T")[0] || "-"}
                          </td>
                          <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{item.exam_result}</td>
                          <td className="py-3 px-4">
                            {item.status === "selesai" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                <CheckCircle2 className="w-3 h-3" /> Selesai
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                                <Clock className="w-3 h-3" /> Belum
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <Link
                              href="/ocr"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#e03153] hover:bg-[#c82646] text-white text-[11px] font-semibold transition-colors"
                            >
                              <Scan className="w-3 h-3" />
                              <span>Tatalaksana</span>
                            </Link>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 text-xs text-slate-500">
                <span>
                  Menampilkan halaman {pagination.current_page} dari {pagination.last_page} ({pagination.total.toLocaleString("id-ID")} data)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.current_page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={pagination.current_page >= pagination.last_page}
                    onClick={() => setPage((p) => Math.min(pagination.last_page, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                  >
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Tab 2: Agregat Excel CKG 14 Desa */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Desa Terpetakan (Excel)</p>
                <p className="text-2xl font-extrabold font-mono text-teal-600 dark:text-teal-400 mt-1">
                  {agregatTotals.villages_count} Desa
                </p>
              </div>
              <div className="p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Total Peserta CKG</p>
                <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
                  {agregatTotals.total_screened.toLocaleString("id-ID")}
                </p>
              </div>
              <div className="p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Total Kasus DM (Dewasa + Lansia)</p>
                <p className="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400 mt-1">
                  {agregatTotals.total_dm_cases.toLocaleString("id-ID")}
                </p>
              </div>
              <div className="p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Total Kasus Hipertensi</p>
                <p className="text-2xl font-extrabold font-mono text-rose-600 dark:text-rose-400 mt-1">
                  {agregatTotals.total_ht_cases.toLocaleString("id-ID")}
                </p>
              </div>
            </div>

            <div className="p-6 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Filter className="w-4 h-4 text-slate-400" />
                  <CustomSelect
                    value={villageFilter}
                    onChange={setVillageFilter}
                    className="min-w-[180px] text-xs"
                    options={[
                      { value: "semua", label: "Semua Desa (14 Desa)" },
                      ...allVillageNames.map((v) => ({ value: v, label: `Desa ${v}` })),
                    ]}
                  />

                  <CustomSelect
                    value={klasterFilter}
                    onChange={(val) => setKlasterFilter(val as "semua" | "dewasa" | "lansia")}
                    className="min-w-[190px] text-xs"
                    options={[
                      { value: "semua", label: "Klaster: Dewasa + Lansia" },
                      { value: "dewasa", label: "Klaster Dewasa Saja" },
                      { value: "lansia", label: "Klaster Lansia Saja" },
                    ]}
                  />

                  <CustomSelect
                    value={diseaseFilter}
                    onChange={(val) => setDiseaseFilter(val as "semua" | "dm" | "ht")}
                    className="min-w-[200px] text-xs"
                    options={[
                      { value: "semua", label: "Penyakit: DM & Hipertensi" },
                      { value: "dm", label: "Fokus Diabetes Melitus (DM)" },
                      { value: "ht", label: "Fokus Hipertensi (HT)" },
                    ]}
                  />
                </div>

                <div className="relative w-full lg:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari nama desa..."
                    value={agregatSearch}
                    onChange={(e) => setAgregatSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3">Desa (Kec. Jiwan)</th>
                      <th className="py-3 px-3 text-right">Peserta CKG</th>
                      {klasterFilter !== "lansia" && diseaseFilter !== "ht" && (
                        <>
                          <th className="py-3 px-3 text-right">Dewasa Skrining DM</th>
                          <th className="py-3 px-3 text-right">Dewasa DM Baru</th>
                          <th className="py-3 px-3 text-right">Dewasa Riwayat DM</th>
                        </>
                      )}
                      {klasterFilter !== "lansia" && diseaseFilter !== "dm" && (
                        <>
                          <th className="py-3 px-3 text-right">Dewasa Skrining HT</th>
                          <th className="py-3 px-3 text-right">Dewasa Hipertensi</th>
                        </>
                      )}
                      {klasterFilter !== "dewasa" && diseaseFilter !== "ht" && (
                        <>
                          <th className="py-3 px-3 text-right">Lansia Skrining DM</th>
                          <th className="py-3 px-3 text-right">Lansia DM Baru</th>
                          <th className="py-3 px-3 text-right">Lansia Riwayat DM</th>
                        </>
                      )}
                      {klasterFilter !== "dewasa" && diseaseFilter !== "dm" && (
                        <>
                          <th className="py-3 px-3 text-right">Lansia Skrining HT</th>
                          <th className="py-3 px-3 text-right">Lansia Hipertensi</th>
                        </>
                      )}
                      <th className="py-3 px-3 text-right">Total DM</th>
                      <th className="py-3 px-3 text-right">Total HT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                    {loadingAgregat ? (
                      <tr>
                        <td colSpan={14} className="py-8 text-center text-slate-500">
                          Memuat data agregat Excel CKG dari database...
                        </td>
                      </tr>
                    ) : agregatRows.length === 0 ? (
                      <tr>
                        <td colSpan={14} className="py-8 text-center text-slate-500">
                          Tidak ada data desa yang cocok.
                        </td>
                      </tr>
                    ) : (
                      agregatRows.map((row) => (
                        <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                            Desa {row.village_name}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold">
                            {row.total_screened.toLocaleString("id-ID")}
                          </td>
                          {klasterFilter !== "lansia" && diseaseFilter !== "ht" && (
                            <>
                              <td className="py-2.5 px-3 text-right font-mono">{row.dewasa_screened_dm.toLocaleString("id-ID")}</td>
                              <td className="py-2.5 px-3 text-right font-mono">{row.dewasa_dm_cases}</td>
                              <td className="py-2.5 px-3 text-right font-mono">{row.dewasa_dm_history}</td>
                            </>
                          )}
                          {klasterFilter !== "lansia" && diseaseFilter !== "dm" && (
                            <>
                              <td className="py-2.5 px-3 text-right font-mono">{row.dewasa_screened_ht.toLocaleString("id-ID")}</td>
                              <td className="py-2.5 px-3 text-right font-mono">{row.dewasa_ht_cases}</td>
                            </>
                          )}
                          {klasterFilter !== "dewasa" && diseaseFilter !== "ht" && (
                            <>
                              <td className="py-2.5 px-3 text-right font-mono">{row.lansia_screened_dm.toLocaleString("id-ID")}</td>
                              <td className="py-2.5 px-3 text-right font-mono">{row.lansia_dm_cases}</td>
                              <td className="py-2.5 px-3 text-right font-mono">{row.lansia_dm_history}</td>
                            </>
                          )}
                          {klasterFilter !== "dewasa" && diseaseFilter !== "dm" && (
                            <>
                              <td className="py-2.5 px-3 text-right font-mono">{row.lansia_screened_ht.toLocaleString("id-ID")}</td>
                              <td className="py-2.5 px-3 text-right font-mono">{row.lansia_ht_cases}</td>
                            </>
                          )}
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-700 dark:text-amber-400">
                            {row.total_dm_cases}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-rose-700 dark:text-rose-400">
                            {row.total_ht_cases}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {excelSources.length > 0 && (
                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 space-y-1">
                  <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Sumber File Excel ASIK Terakhir di Server:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {excelSources.map((src, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-mono px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      >
                        {src.filename} • SHA-256: {src.sha256.slice(0, 12)}...
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Visualisasi Grafik Pembacaan CKG, DM & Hipertensi 14 Desa */}
            {agregatRows.length > 0 && (() => {
              const sortedCkg = [...agregatRows].sort((a, b) => b.total_screened - a.total_screened);
              const maxScreened = Math.max(1, ...sortedCkg.map((r) => r.total_screened));
              const sortedCases = [...agregatRows].sort(
                (a, b) => b.total_dm_cases + b.total_ht_cases - (a.total_dm_cases + a.total_ht_cases)
              );
              const maxCase = Math.max(
                1,
                ...sortedCases.map((r) => Math.max(r.total_dm_cases, r.total_ht_cases))
              );
              return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Chart 1: Peserta CKG per Desa */}
                  <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_16px_38px_-16px_rgba(23,23,23,0.12)] space-y-4">
                    <div className="space-y-0.5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
                        Grafik Cakupan Skrining
                      </p>
                      <h3 className="text-sm font-extrabold text-[#171717] dark:text-white">
                        Total Peserta CKG per Desa (Urut Tertinggi)
                      </h3>
                    </div>
                    <div className="space-y-2.5">
                      {sortedCkg.map((row) => {
                        const pct = Math.max(2, (row.total_screened / maxScreened) * 100);
                        return (
                          <div key={row.id} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#171717] dark:text-zinc-200 truncate">
                                Desa {row.village_name}
                              </span>
                              <span className="font-mono font-bold text-[#7a868c] tabular-nums shrink-0">
                                {row.total_screened.toLocaleString("id-ID")}
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-[#e7e9eb] dark:bg-zinc-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#171717] to-[#e03153] transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Chart 2: Kasus DM vs Hipertensi */}
                  <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_16px_38px_-16px_rgba(23,23,23,0.12)] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
                          Grafik Perbandingan Kasus
                        </p>
                        <h3 className="text-sm font-extrabold text-[#171717] dark:text-white">
                          Diabetes (DM) vs Hipertensi (HT) per Desa
                        </h3>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] font-semibold">
                        <span className="inline-flex items-center gap-1.5 text-[#171717] dark:text-zinc-200">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#e03153]" /> DM
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[#171717] dark:text-zinc-200">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#171717] dark:bg-zinc-400" /> HT
                        </span>
                      </div>
                    </div>
                    <div className="space-y-2.5">
                      {sortedCases.map((row) => {
                        const dmPct = row.total_dm_cases > 0 ? Math.max(3, (row.total_dm_cases / maxCase) * 100) : 0;
                        const htPct = row.total_ht_cases > 0 ? Math.max(3, (row.total_ht_cases / maxCase) * 100) : 0;
                        return (
                          <div key={row.id} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#171717] dark:text-zinc-200 truncate">
                                Desa {row.village_name}
                              </span>
                              <span className="font-mono text-[11px] text-[#7a868c] tabular-nums shrink-0">
                                <strong className="text-[#e03153]">{row.total_dm_cases} DM</strong> •{" "}
                                <strong className="text-[#171717] dark:text-zinc-200">{row.total_ht_cases} HT</strong>
                              </span>
                            </div>
                            <div className="space-y-1">
                              <div className="w-full h-1.5 rounded-full bg-[#e7e9eb] dark:bg-zinc-800 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#e03153] transition-all duration-500"
                                  style={{ width: `${dmPct}%` }}
                                />
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-[#e7e9eb] dark:bg-zinc-800 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#171717] dark:bg-zinc-400 transition-all duration-500"
                                  style={{ width: `${htPct}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Disclaimer & Catatan Cara Baca Data Agregat */}
            <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/75 dark:bg-zinc-900/70 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)] text-xs text-[#4a5258] dark:text-zinc-300 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
                Disclaimer &amp; Catatan Validitas Data
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] leading-relaxed">
                <p>
                  <strong>1. Sumber Data Resmi:</strong> Seluruh angka dihitung langsung dari rekapitulasi Excel{" "}
                  <strong>SehatIndonesiaku (ASIK) Kemenkes RI</strong> di server Puskesmas Jiwan dan diverifikasi kode
                  anti-duplikasi <code>SHA-256</code>.
                </p>
                <p>
                  <strong>2. Cara Baca Grafik:</strong> Kolom <em>Total DM</em> menjumlahkan kasus DM baru dan riwayat
                  (kelompok Dewasa + Lansia). Kolom <em>Total HT</em> menampilkan hasil skrining Hipertensi terkonfirmasi
                  per desa.
                </p>
                <p>
                  <strong>3. Disclaimer Klinis:</strong> Data ini bersifat <strong>agregat surveilans wilayah</strong>{" "}
                  tanpa identitas personal. Keputusan diagnosis, obat, dan rujukan tetap mengacu pada pemeriksaan dokter
                  serta rekam medis individu di SATUSEHAT.
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </AuthGuard>
  );
}
