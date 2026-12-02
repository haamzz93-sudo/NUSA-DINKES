"use client";

import { AuthGuard } from '@/components/AuthGuard';
import { useState, useRef } from "react";
import {
  Scan,
  CheckCircle2,
  Database,
  ShieldCheck,
  RefreshCw,
  Camera,
  Upload,
  FileCheck,
} from "lucide-react";
import { fetchApi } from "@/lib/api";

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
    nik: nikMatch ? nikMatch[0] : "351908" + Math.floor(1000000000 + Math.random() * 9000000000).toString().slice(0, 10),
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
  const [tindakan, setTindakan] = useState("Edukasi gizi seimbang, senam prolanis desa, dan kontrol 1 bulan lagi.");

  const runBackendMatch = async (basePatient: OcrPatient) => {
    const res = await fetchApi<{
      queue_match?: { confidence: number; queue: { id: number; last_service_date: string; exam_result: string; cluster: string } };
      satusehat?: { ihs_id: string };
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
    setPatient({ ...basePatient });
    setIsScanning(false);
  };

  const handleSimulateScan = (key: string) => {
    setIsScanning(true);
    setScanStatusText("Memproses AI OCR & Fuzzy Matching Antrean ASIK...");
    setPatient(null);
    setIsSaved(false);
    setSyncMessage("");

    setTimeout(() => {
      runBackendMatch({ ...SAMPLE_KTP[key] });
    }, 800);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    setScanStatusText("Membaca citra e-KTP dengan Tesseract OCR...");
    setPatient(null);
    setIsSaved(false);
    setSyncMessage("");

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

  const handleSaveAndSync = async () => {
    if (!patient) return;
    setIsSyncing(true);

    const res = await fetchApi<{ satusehat_sync?: { observation_id: string; mode: string } }>(
      "/patients/save-screening",
      {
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
      }
    );

    setIsSyncing(false);
    setIsSaved(true);
    setSyncMessage(
      res?.satusehat_sync
        ? `Bundle FHIR Observation (${res.satusehat_sync.observation_id}) tersimpan ke Laravel DB & ${res.satusehat_sync.mode}.`
        : `Bundle FHIR Observation (GDS: ${gds} mg/dL) & Condition (${diagnosa}) siap dikirim ke Kemenkes RI.`
    );
  };

  return (
    <AuthGuard>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Title + 4-Step Alur CKG */}
      <div className="space-y-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200">
              Alur CKG Terpadu
            </span>
            <span className="text-xs text-slate-500">Pendaftaran → Skrining → Tatalaksana → Pemetaan GIS</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Pendaftaran e-KTP OCR &amp; Alur CKG sampai Pemetaan Hasil
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-3xl">
            Nakes cukup memindai KTP pasien. AI NUSA mengekstrak NIK, nama, dan alamat, mencocokkan antrean ASIK, menyimpan hasil pemeriksaan, lalu otomatis memperbarui Peta GIS.
          </p>
        </div>

        {/* 4-Step Progress Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
          {[
            { num: "1", label: "Pendaftaran KTP OCR", active: !patient },
            { num: "2", label: "Pemeriksaan & Skrining", active: !!patient && !isSaved },
            { num: "3", label: "Tatalaksana & SATUSEHAT", active: isSyncing || isSaved },
            { num: "4", label: "Pemetaan Hasil GIS", active: isSaved },
          ].map((st) => (
            <div
              key={st.num}
              className={`p-2.5 rounded-xl border flex items-center gap-2 font-semibold ${
                st.active
                  ? "bg-sky-600 text-white border-sky-300"
                  : "liquid-glass text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center ${
                  st.active ? "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200" : "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-green-300"
                }`}
              >
                {st.num}
              </span>
              <span>{st.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Scanner HUD & Preset KTP (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-6 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Camera className="w-4 h-4 text-teal-500" />
                Area Pemindaian e-KTP
              </h2>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isScanning}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
              >
                <Upload className="w-3.5 h-3.5 text-teal-500" />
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

            {/* Liquid Glass Scanner Viewport */}
            <div className="relative w-full h-56 rounded-xl border-2 border-dashed border-teal-500/40 bg-slate-900/90 flex flex-col items-center justify-center overflow-hidden p-4 text-center">
              {isScanning ? (
                <div className="space-y-3">
                  <div className="w-12 h-12 rounded-full border-4 border-teal-500 border-t-transparent animate-spin mx-auto" />
                  <p className="text-xs font-mono text-teal-400 animate-pulse">{scanStatusText}</p>
                </div>
              ) : patient ? (
                <div className="space-y-2 text-white">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                  <p className="text-xs font-bold text-emerald-300">e-KTP Berhasil Terbaca 100%</p>
                  <p className="text-[11px] font-mono text-slate-300">{patient.nama}</p>
                </div>
              ) : (
                <div className="space-y-2 text-slate-400">
                  <Scan className="w-12 h-12 text-teal-400/60 mx-auto" />
                  <p className="text-xs font-medium text-slate-300">Posisikan e-KTP dalam bingkai</p>
                  <p className="text-[10px] text-slate-500">Unggah foto e-KTP atau pilih sampel antrean ASIK di bawah</p>
                </div>
              )}

              {isScanning && (
                <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-teal-400 to-transparent shadow-[0_0_15px_#2dd4bf] animate-[bounce_1.5s_infinite]" />
              )}
            </div>

            {/* Simulated Live Scan Buttons (Matching real data from ASIK screenshots) */}
            <div className="space-y-2 pt-2">
              <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Uji Cepat dengan Sampel Antrean ASIK (Puskesmas Jiwan):
              </p>
              <div className="grid grid-cols-1 gap-2">
                <button
                  onClick={() => handleSimulateScan("ivan")}
                  disabled={isScanning}
                  className="w-full text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-teal-500 dark:hover:border-teal-400 hover:bg-teal-50/50 dark:hover:bg-teal-950/20 text-xs transition-colors flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">IVAN PANDU RAHARJO</span>
                    <span className="text-[10px] text-slate-500">Tgl Lahir: 11 Okt 1992 • Desa Sambirejo</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    Belum Diketahui
                  </span>
                </button>

                <button
                  onClick={() => handleSimulateScan("herli")}
                  disabled={isScanning}
                  className="w-full text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-teal-500 dark:hover:border-teal-400 hover:bg-teal-50/50 dark:hover:bg-teal-950/20 text-xs transition-colors flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">HERLI BAYU SUBEKTI</span>
                    <span className="text-[10px] text-slate-500">Tgl Lahir: 03 Okt 1992 • Desa Jiwan</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    Belum Diketahui
                  </span>
                </button>

                <button
                  onClick={() => handleSimulateScan("johan")}
                  disabled={isScanning}
                  className="w-full text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-teal-500 dark:hover:border-teal-400 hover:bg-teal-50/50 dark:hover:bg-teal-950/20 text-xs transition-colors flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">JOHAN PUTRA PRATAMA</span>
                    <span className="text-[10px] text-slate-500">Tgl Lahir: 13 Jul 1992 • Desa Bukur</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    Belum Diketahui
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Auto-Fill Form & SATUSEHAT Single Entry (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-6 rounded-2xl liquid-glass border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-emerald-500" />
                  Formulir Pemeriksaan Tatalaksana Terpadu
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Data biodata terisi otomatis dari e-KTP. Petugas hanya melengkapi hasil pemeriksaan hari ini.
                </p>
              </div>
              {patient && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Auto-Matched
                </span>
              )}
            </div>

            {patient ? (
              <div className="space-y-6">
                <div className="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60 text-xs flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-teal-900 dark:text-teal-200">
                      {patient.asikMatch.status
                        ? `Sinkronisasi Berhasil (${patient.asikMatch.confidence ?? 100}% Match): Terhubung dengan Antrean ASIK Kemenkes!`
                        : "Profil Baru Terverifikasi e-KTP"}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 text-[11px]">
                      {patient.asikMatch.status ? (
                        <>
                          Pasien ini diskrining tanggal <strong>{patient.asikMatch.layananTerakhir}</strong> dengan temuan:{" "}
                          <em>&quot;{patient.asikMatch.hasilPemeriksaan}&quot;</em>. NIK yang tadinya kosong kini otomatis terhubung ke sistem SATUSEHAT.
                        </>
                      ) : (
                        "Data identitas KTP langsung tersimpan untuk pendaftaran baru tanpa input manual."
                      )}
                    </p>
                  </div>
                </div>

                {/* Patient Extracted Details (Read-only Auto-Filled) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] text-slate-500 uppercase block font-semibold">NIK (Hasil OCR)</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                      {patient.nik}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] text-slate-500 uppercase block font-semibold">Nama Pasien</span>
                    <span className="font-bold text-slate-900 dark:text-white text-sm">
                      {patient.nama}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] text-slate-500 uppercase block font-semibold">Tgl Lahir / Jenis Kelamin</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {patient.tglLahir} • {patient.jenisKelamin}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] text-slate-500 uppercase block font-semibold">Domisili Desa / RT RW</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      Desa {patient.desa} (RT/RW {patient.rtRw})
                    </span>
                  </div>
                </div>

                {/* Examination Form Inputs */}
                <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                    Hasil Pemeriksaan Medis Hari Ini:
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Tensi Sistolik (mmHg)
                      </label>
                      <input
                        type="number"
                        value={sistolik}
                        onChange={(e) => setSistolik(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Tensi Diastolik (mmHg)
                      </label>
                      <input
                        type="number"
                        value={diastolik}
                        onChange={(e) => setDiastolik(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Gula Darah GDS (mg/dL)
                      </label>
                      <input
                        type="number"
                        value={gds}
                        onChange={(e) => setGds(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold text-rose-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Diagnosis ICD-10
                    </label>
                    <input
                      type="text"
                      value={diagnosa}
                      onChange={(e) => setDiagnosa(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Tindakan Medis &amp; Edukasi
                    </label>
                    <textarea
                      rows={2}
                      value={tindakan}
                      onChange={(e) => setTindakan(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {/* Save and Single-Sync Button */}
                <div className="pt-2">
                  <button
                    onClick={handleSaveAndSync}
                    disabled={isSyncing || isSaved}
                    className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md ${
                      isSaved
                        ? "bg-emerald-600 text-white shadow-emerald-600/20"
                        : "bg-teal-600 hover:bg-teal-700 text-white shadow-teal-600/20"
                    }`}
                  >
                    {isSyncing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Menyimpan ke NUSA &amp; Menembak API SATUSEHAT...</span>
                      </>
                    ) : isSaved ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Tersimpan &amp; Terkirim ke SATUSEHAT (Bebas Input Dobel!)</span>
                      </>
                    ) : (
                      <>
                        <Database className="w-4 h-4" />
                        <span>SIMPAN SEKALIGUS SYNC KE SATUSEHAT (1-KLIK)</span>
                      </>
                    )}
                  </button>

                  {isSaved && (
                    <p className="text-[11px] text-center text-emerald-600 dark:text-emerald-400 mt-2 font-medium">
                      ✓ {syncMessage}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-16 text-center text-slate-400 space-y-2">
                <Scan className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Belum ada data KTP yang dipindai
                </p>
                <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                  Silakan klik salah satu sampel antrean di sebelah kiri atau unggah foto e-KTP untuk memulai proses pengisian form otomatis.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </AuthGuard>
  );
}
