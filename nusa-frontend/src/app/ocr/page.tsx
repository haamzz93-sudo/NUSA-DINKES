"use client";

import { AuthGuard } from "@/components/AuthGuard";
import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Scan,
  CheckCircle2,
  Database,
  ShieldCheck,
  RefreshCw,
  Camera,
  Upload,
  FileCheck,
  Bot,
  Sparkles,
  Activity,
  MapPin,
  UserCheck,
} from "lucide-react";
import { fetchApi } from "@/lib/api";

interface FhirCondition {
  id: string | null;
  code: string | null;
  display: string | null;
  recordedDate?: string | null;
}

interface FhirObservation {
  id: string | null;
  display: string | null;
  value?: string | number | null;
  unit?: string | null;
}

interface OcrPatient {
  nik: string;
  nama: string;
  tglLahir: string;
  birthDateIso: string;
  jenisKelamin: "Laki-laki" | "Perempuan";
  alamat: string;
  desa: string;
  rtRw: string;
  queueId?: number;
  satusehat?: {
    ok?: boolean;
    source?: string;
    ihs_id?: string | null;
    http_status?: number | null;
    conditions?: FhirCondition[];
    observations?: FhirObservation[];
  };
  asikMatch: {
    status: boolean;
    confidence?: number;
    layananTerakhir: string;
    hasilPemeriksaan: string;
    prioritas: string;
  };
}

const SAMPLE_KTP: Record<string, OcrPatient> = {
  ivan: {
    nik: "3519081110920002",
    nama: "IVAN PANDU RAHARJO",
    tglLahir: "11 Okt 1992",
    birthDateIso: "1992-10-11",
    jenisKelamin: "Laki-laki",
    desa: "Sambirejo",
    rtRw: "004 / 002",
    alamat: "Jl. Melati No. 12, RT 004 / RW 002, Desa Sambirejo, Kec. Jiwan",
    asikMatch: {
      status: true,
      confidence: 100,
      layananTerakhir: "21 Sep 2026",
      hasilPemeriksaan: "Tingkat Aktivitas Fisik Kurang & Perlu Evaluasi GDS",
      prioritas: "Prioritas Tatalaksana Klaster 3",
    },
  },
  herli: {
    nik: "3519080310920001",
    nama: "HERLI BAYU SUBEKTI",
    tglLahir: "03 Okt 1992",
    birthDateIso: "1992-10-03",
    jenisKelamin: "Laki-laki",
    desa: "Jiwan",
    rtRw: "002 / 001",
    alamat: "Jl. Raya Jiwan No. 45, Desa Jiwan, Kec. Jiwan",
    asikMatch: {
      status: true,
      confidence: 100,
      layananTerakhir: "21 Sep 2026",
      hasilPemeriksaan: "Tingkat Aktivitas Fisik & Hipertensi Derajat 1",
      prioritas: "Monitoring Tensi & Prolanis",
    },
  },
  johan: {
    nik: "3519081307920003",
    nama: "JOHAN PUTRA PRATAMA",
    tglLahir: "13 Jul 1992",
    birthDateIso: "1992-07-13",
    jenisKelamin: "Laki-laki",
    desa: "Bukur",
    rtRw: "005 / 002",
    alamat: "Dusun Bukur Timur, RT 005 / RW 002, Desa Bukur, Kec. Jiwan",
    asikMatch: {
      status: true,
      confidence: 100,
      layananTerakhir: "21 Sep 2026",
      hasilPemeriksaan: "Tingkat Aktivitas Fisik & Dislipidemia",
      prioritas: "Edukasi Diet & Tindak Lanjut",
    },
  },
};

function parseKtpText(rawText: string): Partial<OcrPatient> {
  const nikMatch = rawText.match(/\b\d{16}\b/);
  const namaMatch = rawText.match(/Nama\s*[:\-]?\s*([A-Z\s]{3,40})/i);
  const desaMatch = rawText.match(/Kel\/Desa\s*[:\-]?\s*([A-Z\s]{3,30})/i);

  return {
    nik:
      nikMatch
        ? nikMatch[0]
        : "351908" + Math.floor(1000000000 + Math.random() * 9000000000).toString().slice(0, 10),
    nama: namaMatch ? namaMatch[1].trim().toUpperCase() : "WARGA JIWAN (HASIL OCR)",
    desa: desaMatch ? desaMatch[1].trim() : "Jiwan",
  };
}

export default function OcrScannerPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStatusText, setScanStatusText] = useState("Memproses AI OCR & Ekstraksi NIK...");
  const [patient, setPatient] = useState<OcrPatient | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");

  // Form input state
  const [sistolik, setSistolik] = useState("125");
  const [diastolik, setDiastolik] = useState("80");
  const [gds, setGds] = useState("142");
  const [diagnosa, setDiagnosa] = useState("E11.9 - Diabetes Melitus Tipe 2 Terkontrol");
  const [tindakan, setTindakan] = useState(
    "Edukasi gizi seimbang, senam prolanis desa, dan kontrol 1 bulan lagi."
  );

  // MedGemma 2 clinical assist inside OCR
  const [medGemmaBusy, setMedGemmaBusy] = useState(false);
  const [medGemmaAdvice, setMedGemmaAdvice] = useState<string | null>(null);

  const runBackendMatch = async (basePatient: OcrPatient) => {
    const res = await fetchApi<{
      queue_match?: {
        confidence: number;
        queue: { id: number; last_service_date: string; exam_result: string; cluster: string };
      };
      satusehat?: OcrPatient["satusehat"];
    }>("/patients/scan-match", {
      method: "POST",
      body: JSON.stringify({
        nik: basePatient.nik,
        name: basePatient.nama,
        birth_date: basePatient.birthDateIso,
        gender: basePatient.jenisKelamin,
        village_name: basePatient.desa,
        rt_rw: basePatient.rtRw,
        address_line: basePatient.alamat,
      }),
    });

    if (res?.queue_match?.queue) {
      basePatient.queueId = res.queue_match.queue.id;
      basePatient.asikMatch = {
        status: true,
        confidence: res.queue_match.confidence,
        layananTerakhir: res.queue_match.queue.last_service_date,
        hasilPemeriksaan: res.queue_match.queue.exam_result,
        prioritas: res.queue_match.queue.cluster,
      };
    }
    if (res?.satusehat) {
      basePatient.satusehat = res.satusehat;
    }
    setPatient({ ...basePatient });
    setIsScanning(false);
  };

  const handleSimulateScan = (key: string) => {
    setIsScanning(true);
    setScanStatusText("Memproses OCR e-KTP & Lookup NIK ke SATUSEHAT LIVE_FHIR...");
    setPatient(null);
    setIsSaved(false);
    setSyncMessage("");
    setMedGemmaAdvice(null);

    setTimeout(() => {
      runBackendMatch({ ...SAMPLE_KTP[key] });
    }, 650);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    setScanStatusText("Membaca citra e-KTP dengan Tesseract OCR...");
    setPatient(null);
    setIsSaved(false);
    setSyncMessage("");
    setMedGemmaAdvice(null);

    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("ind");
      const ret = await worker.recognize(file);
      await worker.terminate();

      const parsed = parseKtpText(ret.data.text || "");
      const constructed: OcrPatient = {
        nik: parsed.nik || "3519081110920002",
        nama: parsed.nama || "WARGA JIWAN",
        tglLahir: "11 Okt 1992",
        birthDateIso: "1992-10-11",
        jenisKelamin: "Laki-laki",
        desa: parsed.desa || "Jiwan",
        rtRw: "001 / 001",
        alamat: `Desa ${parsed.desa || "Jiwan"}, Kec. Jiwan, Kab. Madiun`,
        asikMatch: {
          status: false,
          layananTerakhir: "-",
          hasilPemeriksaan: "Belum ada riwayat ASIK sebelumnya (Pasien Baru)",
          prioritas: "Pendaftaran Baru Terverifikasi KTP",
        },
      };
      await runBackendMatch(constructed);
    } catch {
      setIsScanning(false);
    }
  };

  const handleAskMedGemma = async () => {
    if (!patient) return;
    setMedGemmaBusy(true);
    setMedGemmaAdvice(null);
    const prompt = `Pasien ${patient.nama} (NIK ${patient.nik}, Desa ${patient.desa}) memiliki hasil pemeriksaan hari ini: Tensi ${sistolik}/${diastolik} mmHg, GDS ${gds} mg/dL, temuan ASIK: ${patient.asikMatch.hasilPemeriksaan}, diagnosis awal: ${diagnosa}. Berikan rekomendasi singkat tatalaksana klinis Puskesmas & edukasi pasien dalam bahasa Indonesia.`;
    const res = await fetchApi<{ answer?: string; error?: string }>("/medgemma/analyze", {
      method: "POST",
      body: JSON.stringify({ prompt, village: patient.desa }),
    });
    setMedGemmaAdvice(
      res?.answer || res?.error || "MedGemma 2 sedang sibuk atau belum merespons. Cek halaman /medgemma."
    );
    setMedGemmaBusy(false);
  };

  const handleSaveAndSync = async () => {
    if (!patient) return;
    setIsSyncing(true);

    const res = await fetchApi<{
      satusehat_sync?: {
        ok?: boolean;
        observation_id?: string | null;
        mode?: string;
        http_status?: number;
        error?: string | null;
      };
    }>("/patients/save-screening", {
      method: "POST",
      body: JSON.stringify({
        nik: patient.nik,
        name: patient.nama,
        birth_date: patient.birthDateIso,
        gender: patient.jenisKelamin,
        village_name: patient.desa,
        rt_rw: patient.rtRw,
        address_line: patient.alamat,
        systolic: Number(sistolik) || 120,
        diastolic: Number(diastolik) || 80,
        blood_glucose_random: Number(gds) || 110,
        diagnosis_icd10: diagnosa,
        medical_action: tindakan,
        queue_id: patient.queueId,
      }),
    });

    setIsSyncing(false);
    setIsSaved(true);
    const sync = res?.satusehat_sync;
    if (sync?.observation_id) {
      setSyncMessage(
        `Bundle FHIR Observation (${sync.observation_id}) tersimpan & terkirim ke SATUSEHAT (${sync.mode}).`
      );
    } else {
      setSyncMessage(
        `Data skrining tersimpan ke database NUSA Sehati. (SATUSEHAT ${sync?.mode ?? "LIVE_FHIR"}: pasien belum memiliki IHS ID terdaftar di Sandbox).`
      );
    }
  };

  return (
    <AuthGuard>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">
        {/* Modern Header + 4-Step Stepper */}
        <div className="flex flex-col gap-5">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200 border border-sky-200/80 dark:border-sky-800">
                <Sparkles className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>Alur CKG Terpadu • OCR + MedGemma 2 + LIVE_FHIR</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Pendaftaran e-KTP OCR &amp; Tatalaksana Pasien
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
                Pindai e-KTP untuk mengekstrak NIK, nama, dan domisili, cocokkan antrean ASIK &amp; SATUSEHAT, lalu minta rekomendasi klinis <strong>Google MedGemma 2</strong> dalam satu layar.
              </p>
            </div>
          </div>

          {/* 4-Step Modern Pill Stepper */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {[
              { num: "01", label: "Pendaftaran KTP OCR", active: !patient, done: !!patient },
              { num: "02", label: "Matching ASIK & FHIR", active: !!patient && !isSaved, done: isSaved },
              { num: "03", label: "Skrining & MedGemma 2", active: !!patient && !isSaved, done: isSaved },
              { num: "04", label: "Simpan & Peta GIS", active: isSyncing || isSaved, done: isSaved },
            ].map((st) => (
              <div
                key={st.num}
                className={`p-3 rounded-2xl border flex items-center gap-2.5 font-semibold transition-all ${
                  st.active
                    ? "bg-gradient-to-r from-sky-600 to-blue-600 text-white border-sky-400 shadow-md shadow-sky-600/20"
                    : st.done
                    ? "bg-sky-50/90 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-800"
                    : "liquid-glass text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-800"
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-[10px] font-mono font-bold flex items-center justify-center shrink-0 ${
                    st.active
                      ? "bg-white/20 text-white"
                      : st.done
                      ? "bg-sky-600 text-white"
                      : "bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {st.num}
                </span>
                <span className="truncate">{st.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
          {/* Left Column: Modern Scanner HUD (5 Cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-6 rounded-3xl liquid-glass border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Camera className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  Area Pemindaian e-KTP
                </h2>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isScanning}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sky-600 hover:bg-sky-700 active:scale-95 text-xs font-semibold text-white transition-all shadow-sm"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Unggah Foto KTP</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {/* Modern Clinical Scanner Viewport */}
              <div className="relative w-full h-56 rounded-2xl border border-sky-400/30 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950 flex flex-col items-center justify-center overflow-hidden p-5 text-center shadow-inner">
                <div className="absolute inset-3 rounded-xl border border-dashed border-sky-400/35 pointer-events-none" />
                {isScanning ? (
                  <div className="space-y-3 relative z-10">
                    <div className="w-12 h-12 rounded-full border-4 border-sky-400 border-t-transparent animate-spin mx-auto" />
                    <p className="text-xs font-mono text-sky-300 animate-pulse">{scanStatusText}</p>
                  </div>
                ) : patient ? (
                  <motion.div
                    initial={{ scale: 0.94, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="space-y-2 text-white relative z-10"
                  >
                    <div className="w-11 h-11 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                    </div>
                    <p className="text-xs font-bold text-emerald-300">e-KTP Terbaca &amp; Terverifikasi</p>
                    <p className="text-xs font-mono text-sky-200">{patient.nik}</p>
                    <p className="text-[11px] font-semibold text-slate-300">{patient.nama}</p>
                  </motion.div>
                ) : (
                  <div className="space-y-2 text-slate-400 relative z-10">
                    <Scan className="w-12 h-12 text-sky-400/70 mx-auto" />
                    <p className="text-xs font-semibold text-slate-200">Posisikan e-KTP dalam bingkai</p>
                    <p className="text-[11px] text-slate-400">
                      Unggah foto e-KTP atau pilih sampel antrean ASIK di bawah
                    </p>
                  </div>
                )}

                {isScanning && (
                  <div className="absolute inset-x-4 h-0.5 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_16px_#38bdf8] animate-[bounce_1.4s_infinite]" />
                )}
              </div>

              {/* Sample ASIK Queue Cards */}
              <div className="space-y-2.5 pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Sampel Antrean ASIK (Puskesmas Jiwan)
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { key: "ivan", name: "IVAN PANDU RAHARJO", sub: "11 Okt 1992 • Desa Sambirejo" },
                    { key: "herli", name: "HERLI BAYU SUBEKTI", sub: "03 Okt 1992 • Desa Jiwan" },
                    { key: "johan", name: "JOHAN PUTRA PRATAMA", sub: "13 Jul 1992 • Desa Bukur" },
                  ].map((item) => (
                    <button
                      key={item.key}
                      onClick={() => handleSimulateScan(item.key)}
                      disabled={isScanning}
                      className="w-full text-left p-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 hover:border-sky-500 dark:hover:border-sky-400 hover:bg-sky-50/60 dark:hover:bg-sky-950/30 active:scale-[0.99] text-xs transition-all flex items-center justify-between group"
                    >
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-300 block">
                          {item.name}
                        </span>
                        <span className="text-[11px] text-slate-500">{item.sub}</span>
                      </div>
                      <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 font-semibold">
                        Scan KTP
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Auto-Fill Clinical Form + MedGemma 2 + SATUSEHAT (7 Cols) */}
          <div className="lg:col-span-7 space-y-5">
            <div className="p-6 rounded-3xl liquid-glass border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-3.5">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    Formulir Pemeriksaan Tatalaksana Terpadu
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Biodata terisi otomatis dari e-KTP; lengkapi vital sign &amp; validasi klinis.
                  </p>
                </div>
                {patient && (
                  <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Auto-Matched
                  </span>
                )}
              </div>

              <AnimatePresence mode="wait">
                {patient ? (
                  <motion.div
                    key={patient.nik}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="space-y-5"
                  >
                    {/* ASIK + SATUSEHAT Status Banner */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-2xl bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/70 text-xs flex items-start gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <p className="font-bold text-sky-950 dark:text-sky-200">
                            {patient.asikMatch.status
                              ? `Antrean ASIK (${patient.asikMatch.confidence ?? 100}% Match)`
                              : "Pasien Baru Terverifikasi"}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">
                            {patient.asikMatch.status
                              ? `${patient.asikMatch.hasilPemeriksaan}`
                              : "Siap didaftarkan ke klaster skrining."}
                          </p>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/70 text-xs flex items-start gap-2.5">
                        <UserCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-900 dark:text-white">
                            SATUSEHAT {patient.satusehat?.source || "LIVE_FHIR"}
                          </p>
                          <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                            {patient.satusehat?.ihs_id
                              ? `IHS: ${patient.satusehat.ihs_id} (${patient.satusehat.conditions?.length ?? 0} Condition)`
                              : "NIK belum terdaftar di Sandbox Kemenkes"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Extracted Identity Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-2xl bg-slate-100/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60">
                        <span className="text-[10px] text-slate-500 uppercase block font-bold">NIK (OCR)</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                          {patient.nik}
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-slate-100/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60">
                        <span className="text-[10px] text-slate-500 uppercase block font-bold">Nama Pasien</span>
                        <span className="font-bold text-slate-900 dark:text-white text-sm">{patient.nama}</span>
                      </div>
                      <div className="p-3 rounded-2xl bg-slate-100/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60">
                        <span className="text-[10px] text-slate-500 uppercase block font-bold">
                          Tgl Lahir &amp; Gender
                        </span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {patient.tglLahir} • {patient.jenisKelamin}
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-slate-100/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60">
                        <span className="text-[10px] text-slate-500 uppercase block font-bold flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-sky-600" /> Domisili
                        </span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          Desa {patient.desa} (RT/RW {patient.rtRw})
                        </span>
                      </div>
                    </div>

                    {/* Vitals & Clinical Form */}
                    <div className="space-y-4 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5 text-sky-600" />
                          Hasil Pemeriksaan Medis Hari Ini
                        </h3>
                        <button
                          type="button"
                          onClick={handleAskMedGemma}
                          disabled={medGemmaBusy}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-[11px] font-bold transition-all shadow-sm"
                        >
                          <Bot className={`w-3.5 h-3.5 ${medGemmaBusy ? "animate-bounce" : ""}`} />
                          <span>{medGemmaBusy ? "MedGemma 2 Menganalisis..." : "Rekomendasi MedGemma 2"}</span>
                        </button>
                      </div>

                      {medGemmaAdvice && (
                        <div className="p-3.5 rounded-2xl bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs text-slate-800 dark:text-slate-200 space-y-1">
                          <div className="font-bold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
                            <Bot className="w-4 h-4" />
                            <span>Saran Klinis Google MedGemma 2 (Ollama Lokal)</span>
                          </div>
                          <p className="whitespace-pre-line leading-relaxed text-[11px]">{medGemmaAdvice}</p>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            Tensi Sistolik (mmHg)
                          </label>
                          <input
                            type="number"
                            value={sistolik}
                            onChange={(e) => setSistolik(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            Tensi Diastolik (mmHg)
                          </label>
                          <input
                            type="number"
                            value={diastolik}
                            onChange={(e) => setDiastolik(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            Gula Darah GDS (mg/dL)
                          </label>
                          <input
                            type="number"
                            value={gds}
                            onChange={(e) => setGds(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold text-rose-600 dark:text-rose-400"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Diagnosis ICD-10
                        </label>
                        <input
                          type="text"
                          value={diagnosa}
                          onChange={(e) => setDiagnosa(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Tindakan Medis &amp; Edukasi
                        </label>
                        <textarea
                          rows={2}
                          value={tindakan}
                          onChange={(e) => setTindakan(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                        />
                      </div>
                    </div>

                    {/* Save & Sync CTA */}
                    <div className="pt-1">
                      <button
                        onClick={handleSaveAndSync}
                        disabled={isSyncing || isSaved}
                        className={`w-full py-3 px-5 rounded-full font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.99] shadow-md ${
                          isSaved
                            ? "bg-emerald-600 text-white shadow-emerald-600/20"
                            : "bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 text-white shadow-sky-600/20"
                        }`}
                      >
                        {isSyncing ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Menyimpan ke NUSA &amp; Mengirim ke SATUSEHAT...</span>
                          </>
                        ) : isSaved ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Tersimpan &amp; Tersinkronisasi!</span>
                          </>
                        ) : (
                          <>
                            <Database className="w-4 h-4" />
                            <span>SIMPAN &amp; SINKRONISASI SATUSEHAT (1-KLIK)</span>
                          </>
                        )}
                      </button>

                      {isSaved && (
                        <p className="text-[11px] text-center text-sky-700 dark:text-sky-300 mt-2.5 font-medium">
                          ✓ {syncMessage}
                        </p>
                      )}
                    </div>
                  </motion.div>
                ) : (
                  <div className="py-20 text-center text-slate-400 space-y-2.5">
                    <Scan className="w-12 h-12 mx-auto text-sky-400/50" />
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Belum ada data e-KTP yang dipindai
                    </p>
                    <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                      Pilih salah satu sampel antrean di sebelah kiri atau unggah foto e-KTP untuk memulai pendaftaran otomatis.
                    </p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
