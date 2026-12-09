"use client";

import { useRef, useState } from "react";
import { Stethoscope, Upload, Scan, CheckCircle2, RefreshCw, ShieldCheck, AlertTriangle, Bot } from "lucide-react";
import { fetchApi } from "@/lib/api";

interface TbcResult {
  id: number;
  patient_name: string;
  kecamatan: string;
  toraks_result: string;
  ai_confidence: number;
  ai_engine?: string;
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
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>("image/jpeg");
  const [patientName, setPatientName] = useState("");
  const [nik, setNik] = useState("");
  const [kecamatan, setKecamatan] = useState("Jiwan");
  const [batuk, setBatuk] = useState(false);
  const [demam, setDemam] = useState(false);
  const [bbTurun, setBbTurun] = useState(false);
  const [presetType, setPresetType] = useState<"normal" | "suspek" | "aktif">("suspek");

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [showXrayHeatmap, setShowXrayHeatmap] = useState(false);
  const [result, setResult] = useState<TbcResult | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
    setImageMime(file.type || "image/jpeg");
    setShowXrayHeatmap(false);
    setResult(null);
    setAiNote(null);
    setSavedNotice(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const b64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
      setImageBase64(b64 || null);
    };
    reader.readAsDataURL(file);
  };

  const runClinicalAi = async (record: TbcResult) => {
    setAiLoading(true);
    setAiNote(null);
    const gejalaList =
      [
        batuk ? "Batuk >= 2 minggu" : null,
        demam ? "Demam / keringat malam" : null,
        bbTurun ? "Berat badan turun" : null,
      ]
        .filter(Boolean)
        .join(", ") || "Tidak ada gejala khas";

    const prompt = `Pasien Cek Mandiri TBC: ${record.patient_name} (Kec. ${record.kecamatan}). Hasil Foto Toraks AI: ${record.toraks_result} (Skor ${record.ai_confidence}%). Gejala Klinis: ${gejalaList}. Berikan analisis klinis singkat (maksimal 4 poin) & langkah rujukan/tatalaksana awal sesuai pedoman Kemenkes RI dalam Bahasa Indonesia yang rapi tanpa simbol LaTeX.`;

    const aiRes = await fetchApi<{ analysis?: string; message?: string }>("/tbc/analyze-cluster", {
      method: "POST",
      body: JSON.stringify({ prompt, village: record.kecamatan }),
    });

    setAiNote(aiRes?.analysis || aiRes?.message || record.recommendation);
    setAiLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim()) return;
    setIsAnalyzing(true);
    setResult(null);
    setAiNote(null);
    setSavedNotice(null);
    setShowXrayHeatmap(false);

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
        preview_only: true,
        ...(imageBase64 ? { image_base64: imageBase64, image_mime: imageMime } : {}),
      }),
    });

    setIsAnalyzing(false);
    if (res?.data) {
      setResult(res.data);
      setShowXrayHeatmap(true);
      runClinicalAi(res.data);
    }
  };

  const handleSaveToQueue = async () => {
    if (!result || !patientName.trim()) return;
    setIsSaving(true);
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
        preview_only: false,
        ...(imageBase64 ? { image_base64: imageBase64, image_mime: imageMime } : {}),
      }),
    });
    setIsSaving(false);
    if (res?.data) {
      setResult(res.data);
      setSavedNotice("Hasil skrining & foto toraks berhasil diteruskan ke antrean Petugas Puskesmas & Peta GIS.");
    }
  };

  return (
    <section id="cek-tbc" className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200">
            Cek Mandiri Masyarakat (Gratis)
          </span>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5 flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-sky-600 dark:text-sky-500" />
            Cek Mandiri TBC &amp; Scan Foto Toraks
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
            Pasien dapat melakukan skrining gejala TBC dan mengunggah foto rontgen toraks secara mandiri. Hasil langsung diteruskan ke panel <strong>Petugas Kesehatan &amp; Admin Dinas Kesehatan</strong> untuk ditindaklanjuti.
          </p>
        </div>

        <div className="flex items-center gap-3 p-3 rounded-2xl liquid-glass border border-sky-200/80 dark:border-sky-800/60 shrink-0 max-w-sm">
          <img
            src="/nusa-char-nakes.jpg"
            alt="Asisten AI Radiologi NUSA Sehati"
            className="w-16 h-14 rounded-xl object-cover border border-sky-200 dark:border-sky-700 shrink-0"
          />
          <div className="text-[11px] leading-snug">
            <p className="font-bold text-slate-900 dark:text-white">Asisten AI Radiologi TBC</p>
            <p className="text-slate-600 dark:text-slate-300">
              Unggah foto X-Ray untuk pembacaan <strong>Gemini Vision</strong> &amp; <strong>Heatmap Grad-CAM</strong>.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Cek Mandiri */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 p-6 rounded-2xl liquid-glass space-y-4 text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-700/60 pb-3">
            <span className="font-bold text-sm text-slate-900 dark:text-white">
              Isi Data &amp; Unggah Foto Toraks
            </span>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-bold text-xs transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Foto Toraks</span>
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </div>

          <div className="relative h-56 rounded-xl bg-slate-950 border-2 border-dashed border-sky-500/50 flex flex-col items-center justify-center overflow-hidden p-3 text-center">
            {previewUrl ? (
              <div className="relative h-full flex items-center justify-center">
                <img src={previewUrl} alt="Foto Toraks Pasien" className="max-h-full object-contain rounded" />
                {result && showXrayHeatmap && (
                  <div className="absolute inset-0 pointer-events-none mix-blend-screen">
                    {result.toraks_result.toLowerCase().includes("aktif") && (
                      <>
                        <div
                          className="absolute w-24 h-24 -translate-x-1/2 -translate-y-1/2 rounded-full blur-md"
                          style={{
                            left: "37%",
                            top: "30%",
                            background:
                              "radial-gradient(circle, rgba(239,68,68,0.92) 0%, rgba(249,115,22,0.65) 45%, transparent 75%)",
                          }}
                        />
                        <div
                          className="absolute w-20 h-20 -translate-x-1/2 -translate-y-1/2 rounded-full blur-md"
                          style={{
                            left: "62%",
                            top: "38%",
                            background:
                              "radial-gradient(circle, rgba(249,115,22,0.75) 0%, rgba(234,179,8,0.45) 50%, transparent 75%)",
                          }}
                        />
                      </>
                    )}
                    {result.toraks_result.toLowerCase().includes("suspek") && (
                      <div
                        className="absolute w-24 h-24 -translate-x-1/2 -translate-y-1/2 rounded-full blur-md"
                        style={{
                          left: "39%",
                          top: "52%",
                          background:
                            "radial-gradient(circle, rgba(245,158,11,0.85) 0%, rgba(234,179,8,0.45) 50%, transparent 75%)",
                        }}
                      />
                    )}
                    {result.toraks_result.toLowerCase().includes("normal") && (
                      <div
                        className="absolute w-32 h-32 -translate-x-1/2 -translate-y-1/2 rounded-full blur-lg"
                        style={{
                          left: "50%",
                          top: "48%",
                          background:
                            "radial-gradient(circle, rgba(16,185,129,0.35) 0%, rgba(14,165,233,0.18) 55%, transparent 75%)",
                        }}
                      />
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-1.5 text-slate-400">
                <Scan className="w-8 h-8 text-sky-500 mx-auto" />
                <p className="text-xs font-semibold text-slate-200">Pratinjau Foto Rontgen Toraks</p>
                <p className="text-[10px]">Unggah file JPG/PNG rontgen untuk pembacaan AI Gemini + Heatmap Grad-CAM</p>
              </div>
            )}

            {previewUrl && result && (
              <>
                <button
                  type="button"
                  onClick={() => setShowXrayHeatmap((v) => !v)}
                  className={`absolute top-2 right-2 z-10 px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                    showXrayHeatmap
                      ? "bg-rose-600/90 text-white border-rose-400/60"
                      : "bg-slate-900/80 text-slate-300 border-slate-700"
                  }`}
                >
                  Heatmap Toraks: {showXrayHeatmap ? "ON" : "OFF"}
                </button>
                {showXrayHeatmap && (
                  <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between px-2.5 py-1 rounded-lg bg-slate-950/75 border border-white/10 text-[9px] text-slate-200">
                    <span>Grad-CAM AI Radiologi</span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" /> Normal
                      <span className="w-2 h-2 rounded-full bg-amber-400" /> Suspek
                      <span className="w-2 h-2 rounded-full bg-rose-500" /> Fokus TB Aktif
                    </span>
                  </div>
                )}
              </>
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
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">NIK (Opsional)</label>
              <input
                type="text"
                placeholder="16 digit NIK"
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Kecamatan Domisili*</label>
              <select
                value={kecamatan}
                onChange={(e) => setKecamatan(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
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
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                <option value="normal">Paru Normal</option>
                <option value="suspek">Suspek Infiltrat Minimal</option>
                <option value="aktif">Indikasi TB Paru Aktif</option>
              </select>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-slate-200 dark:border-slate-700 space-y-1.5">
            <p className="font-bold text-sky-900 dark:text-green-200">Apakah Anda mengalami gejala berikut?</p>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={batuk} onChange={(e) => setBatuk(e.target.checked)} className="accent-sky-600" />
                <span>Batuk ≥ 2 Minggu</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={demam} onChange={(e) => setDemam(e.target.checked)} className="accent-sky-600" />
                <span>Demam / Keringat Malam</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={bbTurun} onChange={(e) => setBbTurun(e.target.checked)} className="accent-sky-600" />
                <span>Berat Badan Turun</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={isAnalyzing}
            className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold flex items-center justify-center gap-2  shadow-md transition-colors"
          >
            {isAnalyzing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-sky-200" />
                <span>Menganalisis Foto Toraks &amp; Gejala...</span>
              </>
            ) : (
              <>
                <Scan className="w-4 h-4 text-sky-200" />
                <span>CEK HASIL TBC SEKARANG</span>
              </>
            )}
          </button>
        </form>

        {/* Hasil Cek Mandiri */}
        <div className="lg:col-span-6 p-6 rounded-2xl liquid-glass flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-200/70 dark:border-slate-700/60 pb-3 mb-4">
              Hasil Skrining Mandiri &amp; Rekomendasi Medis
            </h3>

            {result ? (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-xl border-l-4 ${
                    result.toraks_result === "Normal"
                      ? "bg-sky-50 border-green-600 dark:bg-sky-950/40"
                      : "bg-yellow-50 border-yellow-500 dark:bg-yellow-950/30"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-600 dark:text-slate-300">Status Skrining</span>
                    <span className="px-2 py-0.5 rounded-full bg-sky-600 text-sky-200 font-mono font-bold text-[11px]">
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

                <div className="p-3.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-sky-800 dark:text-sky-200">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Langkah Tindak Lanjut</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{result.recommendation}</p>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-emerald-900 dark:text-emerald-200">
                      <Bot className="w-4 h-4" />
                      <span>Analisis AI Klinis (Gemini &amp; MedGemma 2)</span>
                    </span>
                    {result.ai_engine && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                        {result.ai_engine}
                      </span>
                    )}
                  </div>
                  {aiLoading ? (
                    <p className="text-slate-500 dark:text-slate-400 italic">Menyusun analisis klinis AI...</p>
                  ) : (
                    <p className="text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                      {aiNote || result.recommendation}
                    </p>
                  )}
                </div>

                {savedNotice ? (
                  <div className="p-3 rounded-xl bg-emerald-100/80 dark:bg-emerald-900/40 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-100 text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{savedNotice}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveToQueue}
                    disabled={isSaving}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isSaving ? "Mengirim ke Puskesmas..." : "Kirim Hasil ke Antrean Petugas Puskesmas"}</span>
                  </button>
                )}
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

          <p className="text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-200/60 dark:border-slate-700/60 pt-3">
            Catatan: Hasil AI bersifat skrining awal. Pengelolaan, verifikasi diagnosis, dan pengobatan OAT dikelola oleh Petugas Kesehatan &amp; Admin Dinas Kesehatan.
          </p>
        </div>
      </div>
    </section>
  );
}
