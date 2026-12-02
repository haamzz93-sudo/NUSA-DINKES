"use client";

import { AuthGuard } from '@/components/AuthGuard';
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  FileText,
  Search,
  AlertTriangle,
  CheckCircle2,
  Scan,
  Filter,
  Users,
  Clock,
} from "lucide-react";
import { fetchApi } from "@/lib/api";

interface QueueItem {
  id: number;
  nik: string;
  name: string;
  birth_date: string;
  gender: string;
  village_name: string;
  last_service_date: string;
  exam_result: string;
  cluster: string;
  status: "belum" | "selesai";
}

const FALLBACK_QUEUE: QueueItem[] = [
  {
    id: 1,
    nik: "Belum diketahui",
    name: "HERLI BAYU SUBEKTI",
    birth_date: "1992-10-03",
    gender: "Laki-laki",
    village_name: "Jiwan",
    last_service_date: "2026-09-21",
    exam_result: "Tingkat Aktivitas Fisik & Hipertensi Derajat 1",
    cluster: "Klaster 3 PTM",
    status: "belum",
  },
  {
    id: 2,
    nik: "Belum diketahui",
    name: "IVAN PANDU RAHARJO",
    birth_date: "1992-10-11",
    gender: "Laki-laki",
    village_name: "Sambirejo",
    last_service_date: "2026-09-21",
    exam_result: "Tingkat Aktivitas Fisik Kurang & Evaluasi GDS",
    cluster: "Klaster 3 PTM",
    status: "belum",
  },
  {
    id: 3,
    nik: "Belum diketahui",
    name: "JOHAN PUTRA PRATAMA",
    birth_date: "1992-07-13",
    gender: "Laki-laki",
    village_name: "Bukur",
    last_service_date: "2026-09-21",
    exam_result: "Tingkat Aktivitas Fisik & Dislipidemia",
    cluster: "Klaster 3 PTM",
    status: "belum",
  },
  {
    id: 4,
    nik: "Belum diketahui",
    name: "SYAMIL SABILILLAH",
    birth_date: "2002-07-03",
    gender: "Laki-laki",
    village_name: "Sukolilo",
    last_service_date: "2026-09-22",
    exam_result: "Tingkat Aktivitas Fisik",
    cluster: "Klaster 3 PTM",
    status: "belum",
  },
  {
    id: 5,
    nik: "3519081408650004",
    name: "SUMARNO",
    birth_date: "1965-08-14",
    gender: "Laki-laki",
    village_name: "Kincang Wetan",
    last_service_date: "2026-10-12",
    exam_result: "Hipertensi Terkontrol & Profil Lipid",
    cluster: "Klaster 3 Lansia",
    status: "selesai",
  },
];

export default function TatalaksanaPage() {
  const [items, setItems] = useState<QueueItem[]>(FALLBACK_QUEUE);
  const [statusFilter, setStatusFilter] = useState<"all" | "belum" | "selesai">("all");
  const [search, setSearch] = useState("");
  const [sourceMode, setSourceMode] = useState<"laravel" | "cache">("cache");

  useEffect(() => {
    fetchApi<{ data: QueueItem[] }>("/tatalaksana").then((res) => {
      if (res && Array.isArray(res.data) && res.data.length > 0) {
        setItems(res.data);
        setSourceMode("laravel");
      }
    });
  }, []);

  const filtered = items.filter((item) => {
    const matchStatus = statusFilter === "all" || item.status === statusFilter;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.village_name.toLowerCase().includes(q) ||
      item.exam_result.toLowerCase().includes(q) ||
      item.nik.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <AuthGuard>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              Antrean Tatalaksana ASIK
            </span>
            <span className="text-xs text-slate-500 font-mono">
              Sumber: {sourceMode === "laravel" ? "Laravel Live DB" : "Local Snapshot"}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Daftar Sasaran Perlu Tatalaksana Lanjutan
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            Menampilkan daftar warga hasil skrining CKG Puskesmas Jiwan. Gunakan tombol <strong>Scan KTP</strong> untuk melengkapi NIK yang masih berstatus &quot;Belum diketahui&quot; secara otomatis.
          </p>
        </div>

        <Link
          href="/ocr"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs transition-colors shadow-md shadow-teal-600/20"
        >
          <Scan className="w-4 h-4" />
          <span>Verifikasi KTP Pasien Datang</span>
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Belum Pencatatan Tatalaksana</p>
            <p className="text-2xl font-extrabold font-mono text-rose-600 dark:text-rose-400 mt-1">9.021</p>
          </div>
          <Clock className="w-8 h-8 text-rose-500/40" />
        </div>

        <div className="p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">NIK Belum Diketahui (Lapangan)</p>
            <p className="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400 mt-1">
              {items.filter((i) => i.nik === "Belum diketahui").length} <span className="text-xs font-normal text-slate-500">sampel aktif</span>
            </p>
          </div>
          <AlertTriangle className="w-8 h-8 text-amber-500/40" />
        </div>

        <div className="p-4 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Selesai &amp; Tersinkronisasi</p>
            <p className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
              {items.filter((i) => i.status === "selesai").length}
            </p>
          </div>
          <CheckCircle2 className="w-8 h-8 text-emerald-500/40" />
        </div>
      </div>

      {/* Filters & Table */}
      <div className="p-6 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            {(["all", "belum", "selesai"] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  statusFilter === st
                    ? "bg-teal-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {st === "all" ? "Semua" : st === "belum" ? "Belum Tatalaksana" : "Selesai"}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama, desa, atau temuan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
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
                <th className="py-3 px-4">Temuan Skrining</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
              {filtered.map((item) => (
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
                      {item.gender} • {item.birth_date?.split("T")[0]}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300">Desa {item.village_name}</td>
                  <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                    {item.last_service_date?.split("T")[0]}
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{item.exam_result}</td>
                  <td className="py-3 px-4">
                    {item.status === "selesai" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        <CheckCircle2 className="w-3 h-3" /> Selesai
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                        <Clock className="w-3 h-3" /> Menunggu
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link
                      href="/ocr"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-semibold transition-colors"
                    >
                      <Scan className="w-3 h-3" />
                      <span>Tatalaksana</span>
                    </Link>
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
