"use client";

import { AuthGuard } from '@/components/AuthGuard';
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Stethoscope,
  Upload,
  Scan,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  FileCheck,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { fetchApi } from "@/lib/api";

interface TbcRecord {
  id: number;
  nik: string | null;
  patient_name: string;
  age: number | null;
  kecamatan: string;
  desa: string | null;
  batuk_2_minggu: boolean;
  demam_keringat_malam: boolean;
  berat_badan_turun: boolean;
  toraks_result: string;
  ai_confidence: number;
  findings_json: string[];
  recommendation: string;
  satusehat_status: string;
}

const KECAMATAN_MADIUN = [
  "Jiwan",
  "Balerejo",
  "Dagangan",
  "Dolopo",
  "Geger",
  "Gemarang",
  "Kare",
  "Kebon Sari",
  "Madiun",
  "Mejayan",
  "Pilangkenceng",
  "Saradan",
  "Sawahan",
  "Wonoasri",
  "Wungu",
];

export default function TbcScanToraksPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [patientName, setPatientName] = useState("BUDI SANTOSO");
  const [nik, setNik] = useState("3519081205800001");
  const [age, setAge] = useState("46");
  const [kecamatan, setKecamatan] = useState("Jiwan");
  const [desa, setDesa] = useState("Sambirejo");
  const [batuk, setBatuk] = useState(true);
  const [demam, setDemam] = useState(true);
  const [bbTurun, setBbTurun] = useState(false);
  const [presetType, setPresetType] = useState<"normal" | "suspek" | "aktif">("aktif");

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [latestResult, setLatestResult] = useState<TbcRecord | null>(null);
  const [records, setRecords] = useState<TbcRecord[]>([]);

  const loadRecords = () => {
    fetchApi<{ data: TbcRecord[] }>("/tbc").then((res) => {
      if (res?.data) {
        setRecords(res.data);
      }
    });
  };

  useEffect(() => {
    loadRecords();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleAnalyzeToraks = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAnalyzing(true);
    setLatestResult(null);

    const res = await fetchApi<{ data: TbcRecord }>("/tbc/scan-toraks", {
      method: "POST",
      body: JSON.stringify({
        nik,
        patient_name: patientName,
        age: Number(age) || 40,
        kecamatan,
        desa,
        batuk_2_minggu: batuk,
        demam_keringat_malam: demam,
        berat_badan_turun: bbTurun,
        preset_type: presetType,
      }),
    });

    setTimeout(() => {
      setIsAnalyzing(false);
      if (res?.data) {
        setLatestResult(res.data);
        loadRecords();
      }
    }, 800);
  };

  return (
    <AuthGuard>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-6 rounded-2xl liquid-glass border-l-4 border-l-green-700 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-yellow-400 text-green-950">
              Program Prioritas Dinas Kesehatan
            </span>
            <span className="text-xs font-medium text-green-700 dark:text-green-400">
              AI Radiologi &amp; Surveilans TBC
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Skrining TBC &amp; Scan Foto Toraks (X-Ray) sampai Hasil
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
            Unggah foto rontgen toraks pasien, lakukan skoring gejala klinis, dapatkan pembacaan indikasi TB Paru otomatis, dan langsung petakan kasus ke Peta GIS Kab. Madiun.
          </p>
        </div>

        <Link
          href="/gis"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-700 hover:bg-green-800 text-white font-semibold text-xs transition-colors shadow-md border border-yellow-400/40"
        >
          <MapPin className="w-4 h-4 text-yellow-300" />
          <span>Lihat Peta Sebaran TBC</span>
        </Link>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Upload & Patient Form */}
        <form
          onSubmit={handleAnalyzeToraks}
          className="lg:col-span-6 p-6 rounded-2xl liquid-glass border border-green-200 dark:border-green-900 shadow-sm space-y-5"
        >
          <div className="flex items-center justify-between border-b border-green-200/70 dark:border-green-800/60 pb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-green-700 dark:text-green-400" />
              1. Unggah Foto Toraks &amp; Data Klinis
            </h2>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-yellow-400 hover:bg-yellow-500 text-green-950 font-bold text-xs transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload X-Ray Toraks</span>
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </div>

          {/* X-Ray Preview Box */}
          <div className="relative h-52 rounded-xl bg-slate-950 border-2 border-dashed border-green-600/50 flex flex-col items-center justify-center overflow-hidden p-3 text-center">
            {previewUrl ? (
              <img src={previewUrl} alt="Preview Foto Toraks" className="max-h-full object-contain rounded" />
            ) : (
              <div className="space-y-2 text-slate-400">
                <Scan className="w-10 h-10 text-yellow-400 mx-auto" />
                <p className="text-xs font-semibold text-slate-200">Area Citra Foto Toraks (PA / AP)</p>
                <p className="text-[11px] text-slate-400">
                  Klik &quot;Upload X-Ray Toraks&quot; atau pilih simulasi skenario radiologi di bawah
                </p>
              </div>
            )}
            {isAnalyzing && (
              <div className="absolute inset-0 bg-slate-950/75 flex flex-col items-center justify-center gap-2">
                <RefreshCw className="w-8 h-8 text-yellow-400 animate-spin" />
                <span className="text-xs font-mono text-green-300">Menganalisis Infiltrat &amp; Kavitas Paru...</span>
              </div>
            )}
          </div>

          {/* Preset Radiologi */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Mode Pembacaan / Simulasi Citra Toraks:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "normal", label: "Paru Normal" },
                  { id: "suspek", label: "Suspek Infiltrat" },
                  { id: "aktif", label: "TB Paru Aktif" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPresetType(opt.id)}
                  className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition-all ${
                    presetType === opt.id
                      ? "bg-green-700 text-white border-yellow-400"
                      : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-green-200 dark:border-green-800"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Patient Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Nama Pasien*
              </label>
              <input
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-green-200 dark:border-green-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">NIK</label>
              <input
                type="text"
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-green-200 dark:border-green-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Kecamatan (Kab. Madiun)*
              </label>
              <select
                value={kecamatan}
                onChange={(e) => setKecamatan(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-green-200 dark:border-green-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                {KECAMATAN_MADIUN.map((k) => (
                  <option key={k} value={k}>
                    Kec. {k}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">Desa</label>
                <input
                  type="text"
                  value={desa}
                  onChange={(e) => setDesa(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-green-200 dark:border-green-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">Usia</label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-green-200 dark:border-green-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>
          </div>

          {/* Gejala Klinis */}
          <div className="p-3 rounded-xl bg-green-50/70 dark:bg-green-950/30 border border-green-200 dark:border-green-800 space-y-2 text-xs">
            <p className="font-bold text-green-900 dark:text-green-200 text-[11px]">Skoring Gejala Klinis TBC:</p>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={batuk} onChange={(e) => setBatuk(e.target.checked)} className="accent-green-700" />
                <span>Batuk ≥ 2 Minggu</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={demam} onChange={(e) => setDemam(e.target.checked)} className="accent-green-700" />
                <span>Demam / Keringat Malam</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={bbTurun} onChange={(e) => setBbTurun(e.target.checked)} className="accent-green-700" />
                <span>Berat Badan Turun</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={isAnalyzing}
            className="w-full py-3 px-4 rounded-xl bg-green-700 hover:bg-green-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-colors border-b-2 border-yellow-400"
          >
            {isAnalyzing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-yellow-300" />
                <span>Memproses Scan Foto Toraks...</span>
              </>
            ) : (
              <>
                <Scan className="w-4 h-4 text-yellow-300" />
                <span>ANALISIS FOTO TORAKS &amp; SIMPAN HASIL</span>
              </>
            )}
          </button>
        </form>

        {/* Right: Diagnostic AI Result & SATUSEHAT Sync */}
        <div className="lg:col-span-6 space-y-4">
          <div className="p-6 rounded-2xl liquid-glass border border-green-200 dark:border-green-900 shadow-sm space-y-5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-green-200/70 dark:border-green-800/60 pb-3">
              <FileCheck className="w-4 h-4 text-green-700 dark:text-green-400" />
              2. Hasil Analisis Foto Toraks &amp; Tindak Lanjut
            </h2>

            {latestResult ? (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-xl border-l-4 ${
                    latestResult.toraks_result === "Normal"
                      ? "bg-green-50 border-green-600 dark:bg-green-950/40"
                      : "bg-yellow-50 border-yellow-500 dark:bg-yellow-950/30"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Kesimpulan AI Radiologi Toraks
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono bg-green-700 text-yellow-300">
                      Confidence: {latestResult.ai_confidence}%
                    </span>
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {latestResult.toraks_result}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    Pasien: <strong>{latestResult.patient_name}</strong> • Kec. {latestResult.kecamatan}
                  </p>
                </div>

                <div className="space-y-2 text-xs">
                  <p className="font-bold text-slate-800 dark:text-slate-200">Temuan Zona Paru:</p>
                  <ul className="space-y-1.5">
                    {(latestResult.findings_json || []).map((f, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                        <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-green-800 dark:text-yellow-300">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Rekomendasi Tatalaksana Klinis</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{latestResult.recommendation}</p>
                </div>

                <div className="flex items-center justify-between pt-2 text-[11px]">
                  <span className="text-green-700 dark:text-green-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Tersimpan &amp; Sinkron SATUSEHAT (DiagnosticReport)
                  </span>
                  <Link href="/gis" className="font-bold text-green-800 dark:text-yellow-300 hover:underline flex items-center gap-1">
                    Cek di Peta GIS <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="py-16 text-center text-slate-400 space-y-2">
                <AlertTriangle className="w-10 h-10 mx-auto text-yellow-500/70" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Menunggu Foto Toraks untuk Dianalisis
                </p>
                <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                  Isi data pasien di sebelah kiri dan klik &quot;Analisis Foto Toraks &amp; Simpan Hasil&quot; untuk melihat pembacaan AI dan pemetaan TBC.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live History Table */}
      <div className="p-6 rounded-2xl liquid-glass border border-green-200 dark:border-green-900 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Riwayat Hasil Scan Toraks TBC (Kabupaten Madiun)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-green-50 dark:bg-green-950/60 text-green-900 dark:text-green-200 font-semibold border-b border-green-200 dark:border-green-800">
              <tr>
                <th className="py-3 px-4">Pasien</th>
                <th className="py-3 px-4">Wilayah</th>
                <th className="py-3 px-4">Hasil Scan Toraks</th>
                <th className="py-3 px-4">Skor AI</th>
                <th className="py-3 px-4">Rekomendasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-green-100 dark:divide-green-900/50">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-green-50/40 dark:hover:bg-green-950/20">
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                    {r.patient_name}
                    <span className="block text-[10px] font-mono font-normal text-slate-500">{r.nik || "-"}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                    Kec. {r.kecamatan} {r.desa ? `(${r.desa})` : ""}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.toraks_result === "Normal"
                          ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                          : "bg-yellow-100 text-yellow-900 dark:bg-yellow-900/50 dark:text-yellow-300"
                      }`}
                    >
                      {r.toraks_result}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-green-700 dark:text-green-400">
                    {r.ai_confidence}%
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-md">{r.recommendation}</td>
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
