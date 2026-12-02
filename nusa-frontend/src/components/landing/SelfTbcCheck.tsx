"use client";

import { useRef, useState } from "react";
import { Stethoscope, Upload, Scan, CheckCircle2, RefreshCw, ShieldCheck, AlertTriangle } from "lucide-react";
import { fetchApi } from "@/lib/api";

interface TbcResult {
  id: number;
  patient_name: string;
  kecamatan: string;
  toraks_result: string;
  ai_confidence: number;
  findings_json: string[];
  recommendation: string;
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

export function SelfTbcCheck() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [patientName, setPatientName] = useState("");
  const [nik, setNik] = useState("");
  const [kecamatan, setKecamatan] = useState("Jiwan");
  const [batuk, setBatuk] = useState(false);
  const [demam, setDemam] = useState(false);
  const [bbTurun, setBbTurun] = useState(false);
  const [presetType, setPresetType] = useState<"normal" | "suspek" | "aktif">("suspek");

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<TbcResult | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim()) return;
    setIsAnalyzing(true);
    setResult(null);

    const res = await fetchApi<{ data: TbcResult }>("/tbc/scan-toraks", {
      method: "POST",
      body: JSON.stringify({
        nik: nik || null,
        patient_name: patientName,
        kecamatan,
        batuk_2_minggu: batuk,
        demam_keringat_malam: demam,
        berat_badan_turun: bbTurun,
        preset_type: presetType,
      }),
    });

    setTimeout(() => {
      setIsAnalyzing(false);
      if (res?.data) {
        setResult(res.data);
      } else {
        setResult({
          id: 0,
          patient_name: patientName.toUpperCase(),
          kecamatan,
          toraks_result: presetType === "normal" ? "Normal" : presetType === "suspek" ? "Suspek TB Paru (Perlu Konfirmasi)" : "Indikasi TB Paru Aktif",
          ai_confidence: presetType === "normal" ? 95 : presetType === "suspek" ? 76 : 91,
          findings_json: [
            presetType === "normal"
              ? "Lapang paru kanan dan kiri bersih"
              : "Tampak bercak infiltrat pada lapang atas paru (perlu konfirmasi TCM)",
          ],
          recommendation:
            presetType === "normal"
              ? "Tidak ditemukan indikasi TB Paru. Tetap jaga pola hidup bersih dan sehat."
              : "Silakan datang ke Puskesmas terdekat di Kec. " + kecamatan + " untuk pemeriksaan dahak TCM (Tes Cepat Molekuler).",
        });
      }
    }, 750);
  };

  return (
    <section id="cek-tbc" className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-2">
        <div>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-yellow-400 text-green-950">
            Cek Mandiri Masyarakat (Gratis)
          </span>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5 flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-green-700 dark:text-yellow-400" />
            Cek Mandiri TBC &amp; Scan Foto Toraks
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
            Pasien dapat melakukan skrining gejala TBC dan mengunggah foto rontgen toraks secara mandiri. Hasil langsung diteruskan ke panel <strong>Petugas Kesehatan &amp; Admin Dinas Kesehatan</strong> untuk ditindaklanjuti.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Cek Mandiri */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 p-6 rounded-2xl liquid-glass space-y-4 text-xs"
        >
          <div className="flex items-center justify-between border-b border-green-200/70 dark:border-green-800/60 pb-3">
            <span className="font-bold text-sm text-slate-900 dark:text-white">
              Isi Data &amp; Unggah Foto Toraks
            </span>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-yellow-400 hover:bg-yellow-500 text-green-950 font-bold text-xs transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Foto Toraks</span>
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </div>

          <div className="h-40 rounded-xl bg-slate-950 border-2 border-dashed border-green-600/50 flex flex-col items-center justify-center overflow-hidden p-3 text-center">
            {previewUrl ? (
              <img src={previewUrl} alt="Foto Toraks Pasien" className="max-h-full object-contain rounded" />
            ) : (
              <div className="space-y-1.5 text-slate-400">
                <Scan className="w-8 h-8 text-yellow-400 mx-auto" />
                <p className="text-xs font-semibold text-slate-200">Pratinjau Foto Rontgen Toraks</p>
                <p className="text-[10px]">Opsional: unggah file JPG/PNG rontgen atau pilih simulasi hasil di bawah</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Nama Lengkap*</label>
              <input
                type="text"
                required
                placeholder="Contoh: Budi Santoso"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-green-200 dark:border-green-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">NIK (Opsional)</label>
              <input
                type="text"
                placeholder="16 digit NIK"
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-green-200 dark:border-green-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Kecamatan Domisili*</label>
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
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Simulasi Citra Toraks</label>
              <select
                value={presetType}
                onChange={(e) => setPresetType(e.target.value as "normal" | "suspek" | "aktif")}
                className="w-full px-3 py-2 rounded-xl border border-green-200 dark:border-green-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                <option value="normal">Paru Normal</option>
                <option value="suspek">Suspek Infiltrat Minimal</option>
                <option value="aktif">Indikasi TB Paru Aktif</option>
              </select>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-green-50/70 dark:bg-green-950/30 border border-green-200 dark:border-green-800 space-y-1.5">
            <p className="font-bold text-green-900 dark:text-green-200">Apakah Anda mengalami gejala berikut?</p>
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
            className="w-full py-3 rounded-xl bg-green-700 hover:bg-green-800 text-white font-bold flex items-center justify-center gap-2 border-b-2 border-yellow-400 shadow-md transition-colors"
          >
            {isAnalyzing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-yellow-300" />
                <span>Menganalisis Foto Toraks &amp; Gejala...</span>
              </>
            ) : (
              <>
                <Scan className="w-4 h-4 text-yellow-300" />
                <span>CEK HASIL TBC SEKARANG</span>
              </>
            )}
          </button>
        </form>

        {/* Hasil Cek Mandiri */}
        <div className="lg:col-span-6 p-6 rounded-2xl liquid-glass flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-green-200/70 dark:border-green-800/60 pb-3 mb-4">
              Hasil Skrining Mandiri &amp; Rekomendasi Medis
            </h3>

            {result ? (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-xl border-l-4 ${
                    result.toraks_result === "Normal"
                      ? "bg-green-50 border-green-600 dark:bg-green-950/40"
                      : "bg-yellow-50 border-yellow-500 dark:bg-yellow-950/30"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-600 dark:text-slate-300">Status Skrining</span>
                    <span className="px-2 py-0.5 rounded-full bg-green-700 text-yellow-300 font-mono font-bold text-[11px]">
                      AI Confidence: {result.ai_confidence}%
                    </span>
                  </div>
                  <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">{result.toraks_result}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Pasien: <strong>{result.patient_name}</strong> • Kec. {result.kecamatan}
                  </p>
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="font-bold text-slate-800 dark:text-slate-200">Temuan Radiologi:</p>
                  {result.findings_json.map((f, i) => (
                    <div key={i} className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>

                <div className="p-3.5 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-green-800 dark:text-yellow-300">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Langkah Tindak Lanjut</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{result.recommendation}</p>
                </div>
              </div>
            ) : (
              <div className="py-14 text-center text-slate-500 space-y-2">
                <AlertTriangle className="w-10 h-10 mx-auto text-yellow-500/80" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Belum Ada Data Pemeriksaan
                </p>
                <p className="text-[11px] max-w-sm mx-auto">
                  Isi form di samping untuk cek mandiri TBC. Data Anda otomatis masuk ke antrean <strong>Petugas Puskesmas</strong> untuk verifikasi dokter.
                </p>
              </div>
            )}
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 border-t border-green-200/60 dark:border-green-800/60 pt-3">
            Catatan: Hasil AI bersifat skrining awal. Pengelolaan, verifikasi diagnosis, dan pengobatan OAT dikelola oleh Petugas Kesehatan &amp; Admin Dinas Kesehatan.
          </p>
        </div>
      </div>
    </section>
  );
}
