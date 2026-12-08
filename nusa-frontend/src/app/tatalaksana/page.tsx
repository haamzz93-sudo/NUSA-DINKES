"use client";

import { AuthGuard } from "@/components/AuthGuard";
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
  }, [page, statusFilter, examFilter, nikFilter, search]);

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
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                Database Real SQLite • ASIK Puskesmas Jiwan
              </span>
            </div>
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Muat Ulang</span>
            </button>
            <Link
              href="/ocr"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs transition-colors shadow-md shadow-sky-600/20"
            >
              <Scan className="w-4 h-4" />
              <span>Verifikasi KTP Pasien Datang</span>
            </Link>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("individu")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === "individu"
                ? "bg-sky-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Data Individu Tatalaksana ({summary.total_all.toLocaleString("id-ID")})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("agregat")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === "agregat"
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Data Agregat Excel CKG ({agregatTotals.villages_count} Desa)</span>
          </button>
        </div>

        {activeTab === "individu" ? (
          <>
            {/* Summary Cards (100% Real DB Counts) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Total Pasien Tatalaksana DB</p>
                  <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
                    {summary.total_all.toLocaleString("id-ID")}
                  </p>
                </div>
                <FileText className="w-7 h-7 text-sky-500/40" />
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
                          ? "bg-sky-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                      }`}
                    >
                      {st === "all" ? "Semua Status" : st === "belum" ? "Belum Tatalaksana" : "Selesai"}
                    </button>
                  ))}

                  <select
                    value={examFilter}
                    onChange={(e) => {
                      setExamFilter(e.target.value);
                      setPage(1);
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    <option value="semua">Semua Penyakit / Skrining ({categories.length})</option>
                    {categories.map((cat) => (
                      <option key={cat.exam_result} value={cat.exam_result}>
                        {cat.exam_result} ({cat.total})
                      </option>
                    ))}
                  </select>

                  <select
                    value={nikFilter}
                    onChange={(e) => {
                      setNikFilter(e.target.value as "all" | "has_nik" | "unknown_nik");
                      setPage(1);
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    <option value="all">Semua NIK</option>
                    <option value="has_nik">Hanya Yang Ada NIK</option>
                    <option value="unknown_nik">NIK Belum Diketahui</option>
                  </select>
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
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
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
                      <th className="py-3 px-4">Layanan Terakhir</th>
                      <th className="py-3 px-4">Hasil Pemeriksaan / Penyakit</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                    {loadingIndividu ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">
                          Memuat data pasien real dari database SQLite...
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
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold transition-colors"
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
                  <select
                    value={villageFilter}
                    onChange={(e) => setVillageFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    <option value="semua">Semua Desa (14 Desa)</option>
                    {allVillageNames.map((v) => (
                      <option key={v} value={v}>
                        Desa {v}
                      </option>
                    ))}
                  </select>

                  <select
                    value={klasterFilter}
                    onChange={(e) => setKlasterFilter(e.target.value as "semua" | "dewasa" | "lansia")}
                    className="px-3 py-1.5 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    <option value="semua">Klaster: Dewasa + Lansia</option>
                    <option value="dewasa">Klaster Dewasa Saja</option>
                    <option value="lansia">Klaster Lansia Saja</option>
                  </select>

                  <select
                    value={diseaseFilter}
                    onChange={(e) => setDiseaseFilter(e.target.value as "semua" | "dm" | "ht")}
                    className="px-3 py-1.5 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    <option value="semua">Penyakit: DM &amp; Hipertensi</option>
                    <option value="dm">Fokus Diabetes Melitus (DM)</option>
                    <option value="ht">Fokus Hipertensi (HT)</option>
                  </select>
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
                          Memuat data agregat Excel CKG dari SQLite...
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
          </>
        )}
      </div>
    </AuthGuard>
  );
}
