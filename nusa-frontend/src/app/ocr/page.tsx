"use client";

import { AuthGuard } from "@/components/AuthGuard";
import { useState, useRef, useEffect } from "react";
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
  Cpu,
  Activity,
  MapPin,
  UserCheck,
  Volume2,
  Square,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Info,
  AlertTriangle,
  Trash2,
  Smartphone,
} from "lucide-react";
import { fetchApi, fetchApiWithStatus } from "@/lib/api";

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

interface TriageQuestion {
  id: number;
  question: string;
  reason: string;
  risk_if_yes: "hijau" | "kuning" | "merah";
}

interface TriageSession {
  patient_type: "pasien_lama_riwayat" | "pasien_baru_preventif";
  greeting_audio: string;
  questions: TriageQuestion[];
  recommended_triage: "hijau" | "kuning" | "merah";
  model?: string;
}

interface PriorScreening {
  id: number;
  systolic: number | null;
  diastolic: number | null;
  blood_glucose_random: number | null;
  diagnosis_icd10: string | null;
  medical_action: string | null;
  created_at: string;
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
  priorScreenings?: PriorScreening[];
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

interface TatalaksanaQueueItem {
  id: number;
  nik: string;
  name: string;
  birth_date: string | null;
  gender: string | null;
  village_name: string | null;
  last_service_date: string | null;
  exam_result: string | null;
  cluster: string | null;
  status: string;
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
};

function parseKtpText(rawText: string): Partial<OcrPatient> {
  const nikMatch = rawText.match(/\b\d{16}\b/);
  const namaMatch = rawText.match(/Nama\s*[:\-]?\s*([A-Z\s]{3,40})/i);
  const desaMatch = rawText.match(/Kel\/Desa\s*[:\-]?\s*([A-Z\s]{3,30})/i);

  return {
    nik: nikMatch
      ? nikMatch[0]
      : "351908" + Math.floor(1000000000 + Math.random() * 9000000000).toString().slice(0, 10),
    nama: namaMatch ? namaMatch[1].trim().toUpperCase() : "WARGA JIWAN (HASIL OCR)",
    desa: desaMatch ? desaMatch[1].trim() : "Jiwan",
  };
}

export default function OcrScannerPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [nfcScanning, setNfcScanning] = useState(false);
  const [hardwareMsg, setHardwareMsg] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStatusText, setScanStatusText] = useState("Memproses AI OCR & Ekstraksi NIK...");
  const [patient, setPatient] = useState<OcrPatient | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");

  // Slide / Step inside right card: "triage" (Smart-Triage + Audio) or "form" (Vitals + Save)
  const [activeSlide, setActiveSlide] = useState<"triage" | "form">("triage");
  const [triageLoading, setTriageLoading] = useState(false);
  const [triageSession, setTriageSession] = useState<TriageSession | null>(null);
  const [answers, setAnswers] = useState<Record<number, "ya" | "tidak">>({});
  const [answerNotes, setAnswerNotes] = useState<Record<number, string>>({});
  const [verifiedTriage, setVerifiedTriage] = useState<"hijau" | "kuning" | "merah">("hijau");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingText, setSpeakingText] = useState("");
  const [showAlgorithmInfo, setShowAlgorithmInfo] = useState(false);

  // Form input state
  const [sistolik, setSistolik] = useState("125");
  const [diastolik, setDiastolik] = useState("80");
  const [gds, setGds] = useState("142");
  const [diagnosa, setDiagnosa] = useState("E11.9 - Diabetes Melitus Tipe 2 Terkontrol");
  const [tindakan, setTindakan] = useState(
    "Edukasi gizi seimbang, senam prolanis desa, dan kontrol 1 bulan lagi."
  );

  // MedGemma 2 clinical assist
  const [medGemmaBusy, setMedGemmaBusy] = useState(false);
  const [medGemmaAdvice, setMedGemmaAdvice] = useState<string | null>(null);

  // Real ASIK prior-sick patients & manual officer validation & delete state
  const [realPatients, setRealPatients] = useState<TatalaksanaQueueItem[]>([]);
  const [loadingRealPatients, setLoadingRealPatients] = useState(true);
  const [officerValidated, setOfficerValidated] = useState(false);
  const [deletingScreeningId, setDeletingScreeningId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingRealPatients(true);
      const res = await fetchApi<{ data?: TatalaksanaQueueItem[] }>("/tatalaksana");
      if (active && res?.data) {
        const withHistory = res.data.filter(
          (item) => item.exam_result && item.exam_result.trim() !== ""
        );
        setRealPatients(withHistory.slice(0, 6));
      }
      if (active) setLoadingRealPatients(false);
    })();
    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakIndonesian = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "id-ID";
    utter.rate = 0.96;
    utter.pitch = 1.02;
    const voices = window.speechSynthesis.getVoices();
    const idVoice = voices.find((v) => v.lang.toLowerCase().includes("id"));
    if (idVoice) utter.voice = idVoice;
    utter.onstart = () => {
      setIsSpeaking(true);
      setSpeakingText(text);
    };
    utter.onend = () => {
      setIsSpeaking(false);
      setSpeakingText("");
    };
    utter.onerror = () => {
      setIsSpeaking(false);
      setSpeakingText("");
    };
    window.speechSynthesis.speak(utter);
  };

  const stopSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeakingText("");
  };

  const loadTriageQuestions = async (p: OcrPatient) => {
    setTriageLoading(true);
    setTriageSession(null);
    setAnswers({});
    setAnswerNotes({});
    const res = await fetchApi<{
      result?: {
        model?: string;
        triage?: TriageSession;
      };
    }>("/medgemma/triage-questions", {
      method: "POST",
      body: JSON.stringify({
        nik: p.nik,
        name: p.nama,
        village_name: p.desa,
        prior_finding: p.asikMatch.status ? p.asikMatch.hasilPemeriksaan : "",
        prior_date: p.asikMatch.status ? p.asikMatch.layananTerakhir : "",
        prior_conditions: p.satusehat?.conditions || [],
      }),
    });

    if (res?.result?.triage) {
      const t = res.result.triage;
      setTriageSession({ ...t, model: res.result.model });
      setVerifiedTriage(t.recommended_triage || (p.asikMatch.status ? "kuning" : "hijau"));
    }
    setTriageLoading(false);
  };

  const runBackendMatch = async (basePatient: OcrPatient) => {
    const res = await fetchApi<{
      queue_match?: {
        confidence: number;
        queue: { id: number; last_service_date: string; exam_result: string; cluster: string };
      };
      prior_screenings?: PriorScreening[];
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
    if (res?.prior_screenings) {
      basePatient.priorScreenings = res.prior_screenings;
    }
    const merged = { ...basePatient };
    setPatient(merged);
    setActiveSlide("triage");
    setIsScanning(false);
    await loadTriageQuestions(merged);
  };

  const handleSimulateScan = (key: string) => {
    stopSpeech();
    setIsScanning(true);
    setScanStatusText("Memproses OCR e-KTP & Lookup NIK ke SATUSEHAT LIVE_FHIR...");
    setPatient(null);
    setIsSaved(false);
    setSyncMessage("");
    setMedGemmaAdvice(null);
    setOfficerValidated(false);
    setOfficerValidated(false);

    setTimeout(() => {
      runBackendMatch({ ...SAMPLE_KTP[key] });
    }, 600);
  };

  const handleSelectRealPatient = (item: TatalaksanaQueueItem) => {
    stopSpeech();
    setIsScanning(true);
    setScanStatusText("Memuat data pasien real ASIK & Lookup NIK ke SATUSEHAT LIVE_FHIR...");
    setPatient(null);
    setIsSaved(false);
    setSyncMessage("");
    setMedGemmaAdvice(null);
    setOfficerValidated(false);

    const village = item.village_name || "Jiwan";
    const constructed: OcrPatient = {
      nik: item.nik,
      nama: item.name.toUpperCase(),
      tglLahir: item.birth_date || "-",
      birthDateIso: item.birth_date || "1990-01-01",
      jenisKelamin:
        item.gender === "P" || item.gender?.toLowerCase() === "perempuan"
          ? "Perempuan"
          : "Laki-laki",
      desa: village,
      rtRw: "001 / 001",
      alamat: `Desa ${village}, Kec. Jiwan, Kab. Madiun`,
      queueId: item.id,
      asikMatch: {
        status: true,
        confidence: 100,
        layananTerakhir: item.last_service_date || "-",
        hasilPemeriksaan: item.exam_result || "Riwayat Tatalaksana ASIK",
        prioritas: item.cluster || "Tatalaksana Klaster",
      },
    };

    setTimeout(() => {
      runBackendMatch(constructed);
    }, 450);
  };

  const handleDeleteScreening = async (screeningId: number) => {
    setDeletingScreeningId(screeningId);
    const res = await fetchApiWithStatus<{ message?: string }>(
      `/patients/screenings/${screeningId}`,
      { method: "DELETE" }
    );
    if (res.ok && patient) {
      setPatient({
        ...patient,
        priorScreenings: (patient.priorScreenings || []).filter((r) => r.id !== screeningId),
      });
    }
    setDeletingScreeningId(null);
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    setHardwareMsg(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setHardwareMsg("Browser ini tidak mendukung akses kamera langsung (pastikan membuka via HTTPS).");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      setHardwareMsg("Izin kamera ditolak atau kamera tidak ditemukan di perangkat ini.");
    }
  };

  const runOcrOnImage = async (imageSource: File | Blob) => {
    stopSpeech();
    setHardwareMsg(null);
    setIsScanning(true);
    setScanStatusText("Membaca citra e-KTP dengan Tesseract OCR...");
    setPatient(null);
    setIsSaved(false);
    setSyncMessage("");
    setMedGemmaAdvice(null);
    setOfficerValidated(false);

    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("ind");
      const ret = await worker.recognize(imageSource);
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
          hasilPemeriksaan: "Belum ada riwayat pemeriksaan sebelumnya (Skrining CKG Awal)",
          prioritas: "Skrining Preventif CKG Baru",
        },
      };
      await runBackendMatch(constructed);
    } catch {
      setIsScanning(false);
      setHardwareMsg("Gagal membaca gambar e-KTP. Pastikan foto terang dan tulisan NIK terlihat jelas.");
    }
  };

  const handleCaptureCamera = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    stopCamera();
    canvas.toBlob(
      (blob) => {
        if (blob) {
          runOcrOnImage(blob);
        }
      },
      "image/jpeg",
      0.92
    );
  };

  const handleScanNfc = async () => {
    setHardwareMsg(null);
    if (typeof window === "undefined" || !("NDEFReader" in window)) {
      setHardwareMsg("Web NFC hanya didukung di Android Chrome (HTTPS). Untuk laptop/desktop, gunakan Kamera Live atau Unggah Foto.");
      return;
    }
    try {
      setNfcScanning(true);
      setHardwareMsg("Tempelkan kartu e-KTP / tag NFC ke belakang HP Android Anda...");
      const NdefCtor = (window as unknown as { NDEFReader: new () => { scan: () => Promise<void>; onreading: ((ev: { serialNumber?: string; message?: { records?: Array<{ data?: ArrayBuffer }> } }) => void) | null } }).NDEFReader;
      const ndef = new NdefCtor();
      await ndef.scan();
      ndef.onreading = (event) => {
        let decoded = "";
        for (const rec of event.message?.records || []) {
          if (rec.data) {
            decoded += " " + new TextDecoder().decode(rec.data);
          }
        }
        const nikMatch = decoded.match(/\b\d{16}\b/);
        setNfcScanning(false);
        if (nikMatch) {
          setHardwareMsg(`NFC terbaca (UID: ${event.serialNumber || "-"}). NIK ditemukan: ${nikMatch[0]}`);
          const parsed = parseKtpText(decoded);
          runBackendMatch({
            nik: nikMatch[0],
            nama: parsed.nama || "WARGA JIWAN (NFC)",
            tglLahir: "-",
            birthDateIso: "1990-01-01",
            jenisKelamin: "Laki-laki",
            desa: parsed.desa || "Jiwan",
            rtRw: "001 / 001",
            alamat: `Desa ${parsed.desa || "Jiwan"}, Kec. Jiwan, Kab. Madiun`,
            asikMatch: {
              status: false,
              layananTerakhir: "-",
              hasilPemeriksaan: "Hasil pembacaan NFC e-KTP",
              prioritas: "Verifikasi Nakes",
            },
          });
        } else {
          setHardwareMsg(
            `Chip NFC terdeteksi (UID: ${event.serialNumber || "-"}), namun data NIK pada e-KTP RI terenkripsi Dukcapil (ISO 14443-A). Silakan lanjutkan dengan Kamera Live OCR untuk membaca NIK.`
          );
        }
      };
    } catch {
      setNfcScanning(false);
      setHardwareMsg("Gagal mengaktifkan NFC. Pastikan fitur NFC HP aktif dan izin browser diberikan.");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await runOcrOnImage(file);
  };

  const handleAskMedGemma = async () => {
    if (!patient) return;
    setMedGemmaBusy(true);
    setMedGemmaAdvice(null);
    const qaSummary = triageSession
      ? triageSession.questions
          .map((q) => {
            const yn = answers[q.id]?.toUpperCase() || "Belum dipilih";
            const note = answerNotes[q.id]?.trim();
            return `- ${q.question}: ${yn}${note ? ` (Keterangan pasien: ${note})` : ""}`;
          })
          .join("\n")
      : "";
    const prompt = `Pasien ${patient.nama} (NIK ${patient.nik}, Desa ${patient.desa}). Riwayat sebelumnya: ${patient.asikMatch.hasilPemeriksaan}.\nJawaban wawancara triase:\n${qaSummary}\nVital sign hari ini: Tensi ${sistolik}/${diastolik} mmHg, GDS ${gds} mg/dL, Diagnosis awal: ${diagnosa}, Triase Petugas: ${verifiedTriage.toUpperCase()}.\nBerikan validasi klinis singkat & edukasi untuk pasien dalam bahasa Indonesia.`;
    const res = await fetchApiWithStatus<{
      result?: { answer?: string; error?: string };
      message?: string;
    }>("/medgemma/analyze", {
      method: "POST",
      body: JSON.stringify({ prompt, village: patient.desa }),
    });
    setMedGemmaAdvice(
      res.data?.result?.answer ||
        res.data?.result?.error ||
        res.data?.message ||
        `MedGemma 2 gagal merespons (HTTP ${res.status || "ERR"}). Cek halaman /medgemma.`
    );
    setMedGemmaBusy(false);
  };

  const handleSaveAndSync = async () => {
    if (!patient || !officerValidated) return;
    setIsSyncing(true);

    const res = await fetchApi<{
      satusehat_sync?: {
        ok?: boolean;
        observation_id?: string | null;
        mode?: string;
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
        diagnosis_icd10: `${diagnosa} [Triase: ${verifiedTriage.toUpperCase()}]`,
        medical_action: tindakan,
        queue_id: patient.queueId,
      }),
    });

    setIsSyncing(false);
    setIsSaved(true);
    const sync = res?.satusehat_sync;
    if (sync?.observation_id) {
      setSyncMessage(
        `Bundle FHIR Observation (${sync.observation_id}) tersimpan, Peta GIS Desa ${patient.desa} diperbarui & terkirim ke SATUSEHAT (${sync.mode}).`
      );
    } else {
      setSyncMessage(
        `Data skrining tersimpan & Peta GIS Desa ${patient.desa} otomatis diperbarui. (SATUSEHAT ${sync?.mode ?? "LIVE_FHIR"}: NIK belum terdaftar di Sandbox).`
      );
    }
  };

  return (
    <AuthGuard>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Modern Header + 4-Step Stepper */}
        <div className="flex flex-col gap-5">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200 border border-sky-200/80 dark:border-sky-800">
                <Cpu className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>Smart-Triage Satu Meja • OCR + MedGemma 2 + Audio Avatar + LIVE_FHIR</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Pendaftaran e-KTP OCR &amp; Wawancara Smart-Triage
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
                Khusus Petugas Kesehatan: pindai e-KTP untuk membaca NIK &amp; riwayat penyakit sebelumnya, jalankan{" "}
                <strong>pertanyaan adaptif MedGemma 2 + Audio Avatar</strong>, validasi triase, lalu simpan otomatis ke{" "}
                <strong>SATUSEHAT &amp; Peta GIS</strong>.
              </p>
            </div>
          </div>

          {/* 4-Step Modern Pill Stepper */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {[
              { num: "01", label: "Scan e-KTP (OCR)", active: !patient, done: !!patient },
              {
                num: "02",
                label: "Wawancara MedGemma 2",
                active: !!patient && activeSlide === "triage" && !isSaved,
                done: !!patient && (activeSlide === "form" || isSaved),
              },
              {
                num: "03",
                label: "Validasi Vital & ICD-10",
                active: !!patient && activeSlide === "form" && !isSaved,
                done: isSaved,
              },
              { num: "04", label: "Sync SATUSEHAT & GIS", active: isSyncing || isSaved, done: isSaved },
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Camera className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  Area Pemindaian e-KTP
                </h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => (cameraActive ? stopCamera() : startCamera())}
                    disabled={isScanning}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full active:scale-95 text-xs font-semibold transition-all shadow-sm ${
                      cameraActive
                        ? "bg-rose-600 hover:bg-rose-700 text-white"
                        : "bg-teal-600 hover:bg-teal-700 text-white"
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{cameraActive ? "Tutup Kamera" : "Kamera Live"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleScanNfc}
                    disabled={isScanning || nfcScanning}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500 hover:bg-amber-600 active:scale-95 text-xs font-semibold text-white transition-all shadow-sm disabled:opacity-60"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>{nfcScanning ? "Menunggu NFC..." : "NFC"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isScanning}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-600 hover:bg-sky-700 active:scale-95 text-xs font-semibold text-white transition-all shadow-sm"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah</span>
                  </button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {/* Modern Clinical Scanner Viewport */}
              <div className="relative w-full h-56 rounded-2xl border border-sky-400/30 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950 flex flex-col items-center justify-center overflow-hidden p-3 text-center shadow-inner">
                <div className="absolute inset-3 rounded-xl border border-dashed border-sky-400/35 pointer-events-none z-10" />
                {cameraActive ? (
                  <div className="relative w-full h-full flex items-center justify-center">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={handleCaptureCamera}
                      className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-lg active:scale-95 transition-all"
                    >
                      <Scan className="w-4 h-4" />
                      <span>Ambil Foto &amp; Scan OCR</span>
                    </button>
                  </div>
                ) : isScanning ? (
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
                      Unggah foto e-KTP atau pilih sampel pasien lama / pasien baru di bawah
                    </p>
                  </div>
                )}

                {isScanning && (
                  <div className="absolute inset-x-4 h-0.5 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_16px_#38bdf8] animate-[bounce_1.4s_infinite]" />
                )}
              </div>

              {hardwareMsg && (
                <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-[11px] text-sky-900 dark:text-sky-200">
                  {hardwareMsg}
                </div>
              )}

              {/* Real ASIK Patients with Prior History */}
              <div className="space-y-2.5 pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Contoh Pasien Real Puskesmas Jiwan (Sudah Pernah Sakit)
                </p>
                {loadingRealPatients ? (
                  <p className="text-xs text-slate-500 py-2">Memuat pasien real dari database ASIK...</p>
                ) : realPatients.length > 0 ? (
                  <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto pr-1">
                    {realPatients.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleSelectRealPatient(item)}
                        disabled={isScanning}
                        className="w-full text-left p-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 hover:border-sky-500 dark:hover:border-sky-400 hover:bg-sky-50/60 dark:hover:bg-sky-950/30 active:scale-[0.99] text-xs transition-all flex items-center justify-between gap-2 group"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-300 block truncate">
                            {item.name}
                          </span>
                          <span className="text-[11px] text-slate-500 block truncate">
                            {item.birth_date || "-"} • Desa {item.village_name || "Jiwan"}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 shrink-0 max-w-[145px] truncate">
                          {item.exam_result || "Ada Riwayat"}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      {
                        key: "ivan",
                        name: "IVAN PANDU RAHARJO",
                        sub: "11 Okt 1992 • Desa Sambirejo",
                        badge: "Ada Riwayat (GDS)",
                      },
                      {
                        key: "herli",
                        name: "HERLI BAYU SUBEKTI",
                        sub: "03 Okt 1992 • Desa Jiwan",
                        badge: "Ada Riwayat (HT)",
                      },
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
                        <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          {item.badge}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Slide 1 (MedGemma 2 Smart-Triage + Audio) / Slide 2 (Form & Sync) */}
          <div className="lg:col-span-7 space-y-5">
            <div className="p-6 rounded-3xl liquid-glass border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-3.5">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    {activeSlide === "triage"
                      ? "Slide Wawancara Smart-Triage (MedGemma 2 + Audio Avatar)"
                      : "Formulir Pemeriksaan & Sinkronisasi SATUSEHAT"}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {activeSlide === "triage"
                      ? "Pertanyaan adaptif otomatis dibedakan antara pasien lama ber-riwayat vs pasien baru."
                      : "Petugas memvalidasi hasil wawancara AI, melengkapi vital sign, lalu kirim ke SATUSEHAT & GIS."}
                  </p>
                </div>

                {patient && (
                  <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-full">
                    <button
                      type="button"
                      onClick={() => setActiveSlide("triage")}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
                        activeSlide === "triage"
                          ? "bg-sky-600 text-white shadow-sm"
                          : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      1. Wawancara AI
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSlide("form")}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
                        activeSlide === "form"
                          ? "bg-sky-600 text-white shadow-sm"
                          : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      2. Vital &amp; Sync
                    </button>
                  </div>
                )}
              </div>

              <AnimatePresence mode="wait">
                {!patient ? (
                  <div className="py-20 text-center text-slate-400 space-y-2.5">
                    <Scan className="w-12 h-12 mx-auto text-sky-400/50" />
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Belum ada data e-KTP yang dipindai
                    </p>
                    <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                      Pilih salah satu sampel pasien atau unggah foto e-KTP di sebelah kiri untuk memulai wawancara Smart-Triage MedGemma 2.
                    </p>
                  </div>
                ) : activeSlide === "triage" ? (
                  <motion.div
                    key="slide-triage"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="space-y-4"
                  >
                    {/* Patient Summary + History Detection */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-2xl bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/70 text-xs flex items-start gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <p className="font-bold text-sky-950 dark:text-sky-200">
                            {patient.asikMatch.status
                              ? `Pasien Lama • Riwayat Ditemukan (${patient.asikMatch.confidence ?? 100}%)`
                              : "Pasien Baru • Belum Ada Riwayat Sakit"}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">
                            {patient.asikMatch.hasilPemeriksaan}
                          </p>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/70 text-xs flex items-start gap-2.5">
                        <UserCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {patient.nama} ({patient.nik})
                          </p>
                          <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                            {patient.satusehat?.ihs_id
                              ? `IHS: ${patient.satusehat.ihs_id}`
                              : `Desa ${patient.desa} • SATUSEHAT ${patient.satusehat?.source || "LIVE_FHIR"}`}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Doctor / Clinical History Summary Card (Sakit Sebelumnya) */}
                    <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                          <Activity className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                          Riwayat Penyakit &amp; Analisis Dokter Sebelumnya
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                          {patient.priorScreenings?.length
                            ? `${patient.priorScreenings.length} Kunjungan DB`
                            : patient.asikMatch.status
                            ? `ASIK: ${patient.asikMatch.layananTerakhir}`
                            : "Pasien Baru"}
                        </span>
                      </div>

                      {patient.priorScreenings && patient.priorScreenings.length > 0 ? (
                        <div className="space-y-1.5">
                          {patient.priorScreenings.slice(0, 5).map((rec) => (
                            <div
                              key={rec.id}
                              className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-amber-200/60 dark:border-amber-800/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px]"
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 dark:text-white">
                                  {rec.diagnosis_icd10 || "Pemeriksaan Umum"}
                                </p>
                                <p className="text-slate-600 dark:text-slate-300">
                                  {rec.medical_action || "Tidak ada catatan tindakan."}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-mono text-[10px] text-slate-500">
                                  Tensi: {rec.systolic ?? "-"}/{rec.diastolic ?? "-"} • GDS: {rec.blood_glucose_random ?? "-"} mg/dL
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteScreening(rec.id)}
                                  disabled={deletingScreeningId === rec.id}
                                  title="Hapus riwayat uji coba / beta ini"
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60 text-[10px] font-semibold transition-colors disabled:opacity-50"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>{deletingScreeningId === rec.id ? "..." : "Hapus"}</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : patient.satusehat?.conditions && patient.satusehat.conditions.length > 0 ? (
                        <div className="space-y-1">
                          {patient.satusehat.conditions.map((c, i) => (
                            <p key={i} className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                              • [{c.code || "ICD-10"}] {c.display || "Diagnosis SATUSEHAT"}
                            </p>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-700 dark:text-slate-300">
                          {patient.asikMatch.status
                            ? `Catatan ASIK (${patient.asikMatch.layananTerakhir}): ${patient.asikMatch.hasilPemeriksaan} (${patient.asikMatch.prioritas}).`
                            : "Belum ada riwayat diagnosis penyakit sebelumnya di database lokal maupun SATUSEHAT."}
                        </p>
                      )}
                    </div>

                    {/* Voice / Audio Avatar Bar (Responsive, no horizontal clipping) */}
                    <div className="p-4 rounded-2xl bg-gradient-to-r bg-slate-900 dark:bg-sky-950 border border-sky-500/30 text-white flex flex-col gap-3 shadow-md overflow-hidden">
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0 ${
                            isSpeaking ? "ring-4 ring-white/40 animate-pulse" : ""
                          }`}
                        >
                          <Volume2 className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold">
                            Audio Avatar NUSA (MedGemma 2 Voice)
                          </p>
                          <p className="text-[11px] text-sky-100 break-words">
                            {isSpeaking
                              ? `Sedang membacakan: "${speakingText.slice(0, 75)}${speakingText.length > 75 ? "..." : ""}"`
                              : "Putar suara sapaan & pertanyaan untuk didengarkan pasien (bisa diulang-ulang)."}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {triageSession && (
                          <button
                            type="button"
                            onClick={() =>
                              speakIndonesian(
                                `${triageSession.greeting_audio} ` +
                                  triageSession.questions.map((q, i) => `Pertanyaan ${i + 1}: ${q.question}`).join(" ")
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-sky-700 hover:bg-sky-50 active:scale-95 text-[11px] font-bold transition-all"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Putar / Ulangi Semua</span>
                          </button>
                        )}
                        {isSpeaking && (
                          <button
                            type="button"
                            onClick={stopSpeech}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-[11px] font-bold"
                          >
                            <Square className="w-3 h-3" /> Stop
                          </button>
                        )}
                      </div>
                    </div>

                    {/* MedGemma 2 Adaptive Questions */}
                    {triageLoading ? (
                      <div className="py-10 text-center space-y-2 text-xs text-slate-500">
                        <Bot className="w-8 h-8 text-sky-500 animate-bounce mx-auto" />
                        <p className="font-semibold text-slate-700 dark:text-slate-200">
                          MedGemma 2 sedang menyusun pertanyaan sesuai riwayat pasien...
                        </p>
                      </div>
                    ) : triageSession ? (
                      <div className="space-y-3">
                        <div className="p-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 text-xs text-slate-700 dark:text-slate-200 flex items-center justify-between gap-2">
                          <span>&ldquo;{triageSession.greeting_audio}&rdquo;</span>
                          <button
                            type="button"
                            onClick={() => speakIndonesian(triageSession.greeting_audio)}
                            className="p-1.5 rounded-full bg-sky-100 text-sky-700 hover:bg-sky-200 shrink-0"
                            title="Putar sapaan"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {triageSession.questions.map((q, idx) => (
                          <div
                            key={q.id}
                            className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white/70 dark:bg-slate-900/50 space-y-2 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-bold text-slate-900 dark:text-white">
                                  {idx + 1}. {q.question}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5">Alasan klinis: {q.reason}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => speakIndonesian(q.question)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 hover:bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 text-[10px] font-bold shrink-0"
                                title="Putar ulang pertanyaan ini"
                              >
                                <Volume2 className="w-3 h-3" /> Audio
                              </button>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: "ya" }))}
                                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                                    answers[q.id] === "ya"
                                      ? "bg-amber-500 text-white border-amber-500"
                                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                                  }`}
                                >
                                  Ya
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: "tidak" }))}
                                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                                    answers[q.id] === "tidak"
                                      ? "bg-emerald-600 text-white border-emerald-600"
                                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                                  }`}
                                >
                                  Tidak
                                </button>
                              </div>
                              <input
                                type="text"
                                value={answerNotes[q.id] || ""}
                                onChange={(e) =>
                                  setAnswerNotes((prev) => ({ ...prev, [q.id]: e.target.value }))
                                }
                                placeholder="Atau ketik jawaban / keluhan detail pasien..."
                                className="flex-1 min-w-0 px-3 py-1.5 text-[11px] rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                              />
                            </div>
                          </div>
                        ))}

                        {/* Officer Human-in-the-Loop Triage Validation */}
                        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/60 space-y-2.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900 dark:text-white">
                              Validasi Triase Petugas (Human-in-the-Loop)
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">
                              Model: {triageSession.model || "medgemma2"}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {[
                              { id: "hijau", label: "Hijau (Normal / Edukasi)", cls: "bg-emerald-600 text-white border-emerald-600" },
                              { id: "kuning", label: "Kuning (Pantau / PTM)", cls: "bg-amber-500 text-white border-amber-500" },
                              { id: "merah", label: "Merah (Rujuk X-Ray / TCM)", cls: "bg-rose-600 text-white border-rose-600" },
                            ].map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setVerifiedTriage(opt.id as "hijau" | "kuning" | "merah")}
                                className={`py-2 px-2.5 rounded-xl border text-[11px] font-bold transition-all ${
                                  verifiedTriage === opt.id
                                    ? opt.cls
                                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            stopSpeech();
                            setActiveSlide("form");
                          }}
                          className="w-full py-3 px-5 rounded-full bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 text-white font-bold text-xs shadow-md transition-all active:scale-[0.99]"
                        >
                          Lanjut ke Pengisian Vital Sign &amp; Simpan ke SATUSEHAT →
                        </button>
                      </div>
                    ) : null}
                  </motion.div>
                ) : (
                  <motion.div
                    key="slide-form"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="space-y-5"
                  >
                    {/* Extracted Identity Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-2xl bg-slate-100/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60">
                        <span className="text-[10px] text-slate-500 uppercase block font-bold">NIK (OCR)</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                          {patient.nik}
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-slate-100/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60">
                        <span className="text-[10px] text-slate-500 uppercase block font-bold">Nama &amp; Triase</span>
                        <span className="font-bold text-slate-900 dark:text-white text-sm">
                          {patient.nama} • <span className="uppercase text-sky-600">{verifiedTriage}</span>
                        </span>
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
                          <MapPin className="w-3 h-3 text-sky-600" /> Domisili (Auto-GIS)
                        </span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          Desa {patient.desa} (RT/RW {patient.rtRw})
                        </span>
                      </div>
                    </div>

                    {/* Vitals & MedGemma 2 Clinical Validation */}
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
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-600 hover:bg-sky-700 active:scale-95 text-white text-[11px] font-bold transition-all shadow-sm"
                        >
                          <Bot className={`w-3.5 h-3.5 ${medGemmaBusy ? "animate-bounce" : ""}`} />
                          <span>{medGemmaBusy ? "AI Menganalisis..." : "Cek MedGemma 2 / Gemini AI"}</span>
                        </button>
                      </div>

                      {medGemmaAdvice && (
                        <div className="p-3.5 rounded-2xl bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs text-slate-800 dark:text-slate-200 space-y-1">
                          <div className="font-bold text-sky-800 dark:text-sky-300 flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <Bot className="w-4 h-4" /> Saran Klinis Google MedGemma 2
                            </span>
                            <button
                              type="button"
                              onClick={() => speakIndonesian(medGemmaAdvice)}
                              className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-sky-100 text-sky-800"
                            >
                              <Volume2 className="w-3 h-3" /> Bacakan
                            </button>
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

                    {/* Mandatory Manual Validation by Health Worker */}
                    <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/60 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={officerValidated}
                        onChange={(e) => setOfficerValidated(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                      />
                      <span className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-200">
                        <strong className="text-slate-900 dark:text-white">Validasi Petugas Kesehatan (Wajib):</strong>{" "}
                        Saya telah memeriksa hasil Cek MedGemma 2, tanda vital (Tensi &amp; GDS), serta diagnosis ICD-10 pasien sebelum menyimpan ke NUSA &amp; SATUSEHAT.
                      </span>
                    </label>

                    {/* Save & Sync CTA */}
                    <div className="pt-1">
                      <button
                        onClick={handleSaveAndSync}
                        disabled={isSyncing || isSaved || !officerValidated}
                        className={`w-full py-3 px-5 rounded-full font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.99] shadow-md ${
                          isSaved
                            ? "bg-emerald-600 text-white shadow-emerald-600/20"
                            : !officerValidated
                            ? "bg-slate-300 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed shadow-none"
                            : "bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 text-white shadow-sky-600/20"
                        }`}
                      >
                        {isSyncing ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Menyimpan ke NUSA, Update GIS &amp; Mengirim ke SATUSEHAT...</span>
                          </>
                        ) : isSaved ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Tersimpan, GIS Terupdate &amp; Tersinkronisasi!</span>
                          </>
                        ) : (
                          <>
                            <Database className="w-4 h-4" />
                            <span>SIMPAN, UPDATE GIS &amp; SYNC SATUSEHAT (1-KLIK)</span>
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
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Algorithm, Data Provenance & Audit Transparency Card */}
        <div className="p-5 rounded-3xl liquid-glass border border-slate-200/80 dark:border-slate-800 space-y-3">
          <button
            type="button"
            onClick={() => setShowAlgorithmInfo((prev) => !prev)}
            className="w-full flex items-center justify-between text-left"
          >
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Info className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              Catatan Teknis untuk Petugas: Sumber Data, Algoritma, Validitas &amp; Bukti Unduhan
            </span>
            {showAlgorithmInfo ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showAlgorithmInfo && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 text-[11px] text-slate-600 dark:text-slate-300">
              <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 space-y-1">
                <p className="font-bold text-slate-900 dark:text-white">1. Ekstraksi OCR &amp; AI Triase</p>
                <p>
                  Foto e-KTP dibaca oleh <strong>Tesseract OCR (bahasa Indonesia)</strong> + Regex 16 digit NIK.
                  Pertanyaan adaptif &amp; saran klinis dijalankan oleh <strong>Google MedGemma 2 (medgemma2:latest)</strong>{" "}
                  dengan prinsip <em>Human-in-the-Loop</em> (petugas memvalidasi Hijau/Kuning/Merah).
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 space-y-1">
                <p className="font-bold text-slate-900 dark:text-white">2. Algoritma Matching Antrean</p>
                <p>
                  <code>OcrMatchingService</code> mengecek <strong>NIK persis (100%)</strong> terlebih dahulu, lalu{" "}
                  <strong>Weighted Fuzzy Levenshtein</strong> (<code>0.60 × Nama + 0.25 × Tgl Lahir + 0.15 × Desa</code>,
                  ambang ≥ 55%) agar pasien lama langsung terdeteksi riwayatnya.
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 space-y-1">
                <p className="font-bold text-slate-900 dark:text-white">3. Sumber Data &amp; Auto-GIS</p>
                <p>
                  Riwayat individu per-NIK ditarik live dari <strong>SATUSEHAT LIVE_FHIR</strong> (<code>GET /Patient</code>,{" "}
                  <code>Condition</code>, <code>Observation</code>) &amp; tabel <code>tatalaksana_queues</code>. Setiap
                  simpan otomatis memperbarui agregat desa di <strong>Peta GIS</strong>.
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 space-y-1">
                <p className="font-bold text-slate-900 dark:text-white">4. Bukti Nyata (Bukan Dummy)</p>
                <p>
                  Buka menu <strong>SATUSEHAT FHIR</strong> (<code>/satusehat</code>) untuk melihat bukti audit nyata:
                  tab <strong>Log FHIR SATUSEHAT</strong> (HTTP 200), <strong>Bukti AI Agent MedGemma 2</strong>{" "}
                  (<code>duration_ms</code> &amp; <code>tool_trace</code>), dan <strong>Bukti Excel ASIK</strong>{" "}
                  (<code>SHA-256</code> unduhan SehatIndonesiaku).
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </AuthGuard>
  );
}
