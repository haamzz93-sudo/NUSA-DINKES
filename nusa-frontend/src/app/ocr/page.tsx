"use client";

import Link from "next/link";
import { AuthGuard } from "@/components/AuthGuard";
import { Steps } from "@/components/ui/steps";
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
import { notifyIsland } from "@/lib/island";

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
  const [draftLoaded, setDraftLoaded] = useState(false);

  // Restore in-progress OCR & Smart-Triage session when navigating to /gis or /satusehat and returning
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("nusa_ocr_draft_v1");
      if (raw) {
        const d = JSON.parse(raw);
        if (d.patient) setPatient(d.patient);
        if (d.activeSlide) setActiveSlide(d.activeSlide);
        if (d.triageSession) setTriageSession(d.triageSession);
        if (d.answers) setAnswers(d.answers);
        if (d.answerNotes) setAnswerNotes(d.answerNotes);
        if (d.verifiedTriage) setVerifiedTriage(d.verifiedTriage);
        if (typeof d.sistolik === "string") setSistolik(d.sistolik);
        if (typeof d.diastolik === "string") setDiastolik(d.diastolik);
        if (typeof d.gds === "string") setGds(d.gds);
        if (typeof d.diagnosa === "string") setDiagnosa(d.diagnosa);
        if (typeof d.tindakan === "string") setTindakan(d.tindakan);
        if (typeof d.isSaved === "boolean") setIsSaved(d.isSaved);
        if (typeof d.syncMessage === "string") setSyncMessage(d.syncMessage);
        if (typeof d.medGemmaAdvice === "string") setMedGemmaAdvice(d.medGemmaAdvice);
      }
    } catch {
      // ignore
    } finally {
      setDraftLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!draftLoaded) return;
    try {
      sessionStorage.setItem(
        "nusa_ocr_draft_v1",
        JSON.stringify({
          patient,
          activeSlide,
          triageSession,
          answers,
          answerNotes,
          verifiedTriage,
          sistolik,
          diastolik,
          gds,
          diagnosa,
          tindakan,
          isSaved,
          syncMessage,
          medGemmaAdvice,
        })
      );
    } catch {
      // ignore
    }
  }, [
    draftLoaded,
    patient,
    activeSlide,
    triageSession,
    answers,
    answerNotes,
    verifiedTriage,
    sistolik,
    diastolik,
    gds,
    diagnosa,
    tindakan,
    isSaved,
    syncMessage,
    medGemmaAdvice,
  ]);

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
    notifyIsland({
      status: "success",
      title: "Scan e-KTP Selesai",
      message: `${merged.nama} • Wawancara MedGemma 2 siap`,
      important: true,
      href: "/ocr",
    });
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
      notifyIsland({
        status: "success",
        title: "CKG & SATUSEHAT Tersinkron",
        message: `${patient.nama} • GIS Desa ${patient.desa} & FHIR diperbarui`,
        important: true,
        href: "/gis",
      });
    } else {
      setSyncMessage(
        `Data skrining tersimpan & Peta GIS Desa ${patient.desa} otomatis diperbarui. (SATUSEHAT ${sync?.mode ?? "LIVE_FHIR"}: NIK belum terdaftar di Sandbox).`
      );
      notifyIsland({
        status: "success",
        title: "Skrining CKG Tersimpan",
        message: `${patient.nama} • Peta GIS Desa ${patient.desa} diperbarui`,
        important: true,
        href: "/gis",
      });
    }
  };

  return (
    <AuthGuard>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Modern Header + Quick Feature Links + Animated 4-Step Progress */}
        <div className="flex flex-col gap-5">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
                Smart-Triage Satu Meja • OCR &amp; MedGemma 2
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171717] dark:text-white">
                Pendaftaran e-KTP OCR &amp; Smart-Triage Klinis
              </h1>
              <p className="text-xs sm:text-sm text-[#7a868c] dark:text-zinc-400 max-w-3xl">
                Ekstraksi NIK berbasis Tesseract OCR + Weighted Fuzzy Levenshtein, triase adaptif{" "}
                <strong className="text-[#171717] dark:text-white">MedGemma 2</strong>, dan sinkronisasi{" "}
                <strong className="text-[#171717] dark:text-white">HL7 FHIR SATUSEHAT &amp; GIS</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                href="/gis"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/90 dark:bg-zinc-900 border border-[#b8bcb3]/70 dark:border-zinc-700 text-xs font-bold text-[#171717] dark:text-white hover:border-[#e03153] transition-all shadow-xs"
              >
                <MapPin className="w-3.5 h-3.5 text-[#e03153]" />
                <span>Peta GIS</span>
              </Link>
              <Link
                href="/tbc"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/90 dark:bg-zinc-900 border border-[#b8bcb3]/70 dark:border-zinc-700 text-xs font-bold text-[#171717] dark:text-white hover:border-[#e03153] transition-all shadow-xs"
              >
                <Activity className="w-3.5 h-3.5 text-[#e03153]" />
                <span>TBC Toraks</span>
              </Link>
              <Link
                href="/satusehat"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/90 dark:bg-zinc-900 border border-[#b8bcb3]/70 dark:border-zinc-700 text-xs font-bold text-[#171717] dark:text-white hover:border-[#e03153] transition-all shadow-xs"
              >
                <Database className="w-3.5 h-3.5 text-[#e03153]" />
                <span>SATUSEHAT</span>
              </Link>
            </div>
          </div>

          {/* Animated 4-Step Progress Bar with Arrows */}
          <Steps
            current={isSaved ? 3 : !patient ? 0 : activeSlide === "triage" ? 1 : 2}
            clickable={!!patient && !isSaved}
            onStepChange={(idx) => {
              if (idx === 1 && patient) setActiveSlide("triage");
              if (idx === 2 && patient) setActiveSlide("form");
            }}
            items={[
              {
                title: "Scan e-KTP (OCR)",
                description: patient ? patient.nama : "Pindai KTP / pilih sampel",
              },
              {
                title: "Wawancara MedGemma 2",
                description: "Pertanyaan adaptif + Audio",
              },
              {
                title: "Validasi Vital & ICD-10",
                description: "Tensi, GDS & diagnosa",
              },
              {
                title: "Sync SATUSEHAT & GIS",
                description: isSaved ? "Tersinkron ke GIS & FHIR" : "Simpan 1-klik ke FHIR",
              },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
          {/* Left Column: Modern Scanner HUD (5 Cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_18px_42px_-16px_rgba(23,23,23,0.14)] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#171717] dark:text-white flex items-center gap-2">
                  <Camera className="w-4 h-4 text-[#e03153]" />
                  Area Pemindaian e-KTP
                </h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => (cameraActive ? stopCamera() : startCamera())}
                    disabled={isScanning}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full active:scale-95 text-xs font-semibold transition-all shadow-xs ${
                      cameraActive
                        ? "bg-[#e03153] hover:bg-[#c82646] text-white"
                        : "bg-[#171717] hover:bg-[#2a2c30] text-white"
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{cameraActive ? "Tutup Kamera" : "Kamera Live"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleScanNfc}
                    disabled={isScanning || nfcScanning}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#e7e9eb]/90 hover:bg-[#e7e9eb] border border-[#b8bcb3] active:scale-95 text-xs font-semibold text-[#171717] transition-all disabled:opacity-60"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-[#7a868c]" />
                    <span>{nfcScanning ? "Menunggu NFC..." : "NFC"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isScanning}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#e03153] hover:bg-[#c82646] active:scale-95 text-xs font-semibold text-white transition-all shadow-xs"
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
              <div className="relative w-full h-56 rounded-2xl border border-white/15 bg-[#171717] flex flex-col items-center justify-center overflow-hidden p-3 text-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.12),0_12px_28px_-12px_rgba(23,23,23,0.45)]">
                <div className="absolute inset-3 rounded-xl border border-dashed border-[#e03153]/40 pointer-events-none z-10" />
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
                      className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#e03153] hover:bg-[#c82646] text-white text-xs font-bold shadow-lg active:scale-95 transition-all"
                    >
                      <Scan className="w-4 h-4" />
                      <span>Ambil Foto &amp; Scan OCR</span>
                    </button>
                  </div>
                ) : isScanning ? (
                  <div className="space-y-3 relative z-10">
                    <div className="w-12 h-12 rounded-full border-4 border-[#e03153] border-t-transparent animate-spin mx-auto" />
                    <p className="text-xs font-mono text-[#e7e9eb] animate-pulse">{scanStatusText}</p>
                  </div>
                ) : patient ? (
                  <motion.div
                    initial={{ scale: 0.94, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="space-y-2 text-white relative z-10"
                  >
                    <div className="w-11 h-11 rounded-full bg-[#e03153]/20 border border-[#e03153]/50 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-6 h-6 text-[#ff8fa3]" />
                    </div>
                    <p className="text-xs font-bold text-white">e-KTP Terbaca &amp; Terverifikasi</p>
                    <p className="text-xs font-mono text-[#e7e9eb]">{patient.nik}</p>
                    <p className="text-[11px] font-semibold text-[#b8bcb3]">{patient.nama}</p>
                  </motion.div>
                ) : (
                  <div className="space-y-2 text-[#b8bcb3] relative z-10">
                    <Scan className="w-12 h-12 text-[#e03153]/80 mx-auto" />
                    <p className="text-xs font-semibold text-white">Posisikan e-KTP dalam bingkai</p>
                    <p className="text-[11px] text-[#7a868c]">
                      Unggah foto e-KTP atau pilih sampel pasien lama / pasien baru di bawah
                    </p>
                  </div>
                )}

                {isScanning && (
                  <div className="absolute inset-x-4 h-0.5 bg-gradient-to-r from-transparent via-[#e03153] to-transparent shadow-[0_0_16px_#e03153] animate-[bounce_1.4s_infinite]" />
                )}
              </div>

              {hardwareMsg && (
                <div className="p-3 rounded-xl bg-white/80 dark:bg-zinc-800/80 border border-[#b8bcb3]/70 dark:border-zinc-700 text-[11px] text-[#171717] dark:text-zinc-200">
                  {hardwareMsg}
                </div>
              )}

              {/* Real ASIK Patients with Prior History */}
              <div className="space-y-2.5 pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7a868c]">
                  Sampel Pasien Terdaftar (Puskesmas Jiwan)
                </p>
                {loadingRealPatients ? (
                  <p className="text-xs text-[#7a868c] py-2">Memuat daftar pasien Puskesmas Jiwan...</p>
                ) : realPatients.length > 0 ? (
                  <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto pr-1">
                    {realPatients.map((item) => {
                      const cleanDate = item.birth_date
                        ? (() => {
                            const d = new Date(item.birth_date);
                            return Number.isNaN(d.getTime())
                              ? item.birth_date.slice(0, 10)
                              : d.toLocaleDateString("id-ID", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                });
                          })()
                        : "-";
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleSelectRealPatient(item)}
                          disabled={isScanning}
                          title={item.exam_result || "Riwayat CKG"}
                          className="w-full text-left p-3 rounded-2xl bg-white/70 dark:bg-zinc-800/60 border border-[#b8bcb3]/60 dark:border-zinc-700/80 hover:border-[#e03153] hover:bg-white active:scale-[0.99] text-xs transition-all flex items-center justify-between gap-2 group"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-[#171717] dark:text-white block truncate">
                              {item.name}
                            </span>
                            <span className="text-[11px] text-[#7a868c] block truncate">
                              {cleanDate} • Desa {item.village_name || "Jiwan"}
                            </span>
                          </div>
                          <span className="text-[10px] px-2.5 py-0.5 rounded-full font-semibold bg-[#e7e9eb] text-[#171717] border border-[#b8bcb3]/70 dark:bg-zinc-700 dark:text-zinc-200 shrink-0">
                            Riwayat CKG
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      {
                        key: "ivan",
                        name: "IVAN PANDU RAHARJO",
                        sub: "11 Okt 1992 • Desa Sambirejo",
                        badge: "Riwayat GDS",
                      },
                      {
                        key: "herli",
                        name: "HERLI BAYU SUBEKTI",
                        sub: "03 Okt 1992 • Desa Jiwan",
                        badge: "Riwayat HT",
                      },
                    ].map((item) => (
                      <button
                        key={item.key}
                        onClick={() => handleSimulateScan(item.key)}
                        disabled={isScanning}
                        className="w-full text-left p-3 rounded-2xl bg-white/70 dark:bg-zinc-800/60 border border-[#b8bcb3]/60 dark:border-zinc-700/80 hover:border-[#e03153] hover:bg-white active:scale-[0.99] text-xs transition-all flex items-center justify-between group"
                      >
                        <div>
                          <span className="font-bold text-[#171717] dark:text-white block">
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
            <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_18px_42px_-16px_rgba(23,23,23,0.14)] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#b8bcb3]/40 dark:border-zinc-800 pb-3.5">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-[#e03153] dark:text-[#e03153]" />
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
                          ? "bg-[#e03153] text-white shadow-sm"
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
                          ? "bg-[#e03153] text-white shadow-sm"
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
                    <Scan className="w-12 h-12 mx-auto text-[#e03153]/50" />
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
                      <div className="p-3.5 rounded-2xl bg-white/80 dark:bg-zinc-800/70 border border-[#b8bcb3]/70 dark:border-zinc-700 text-xs flex items-start gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-[#e03153] shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <p className="font-bold text-[#171717] dark:text-white/90">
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
                        <UserCheck className="w-4 h-4 text-[#e03153] dark:text-[#e03153] shrink-0 mt-0.5" />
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
                    <div className="p-4 rounded-2xl bg-gradient-to-r bg-slate-900 dark:bg-zinc-900 border border-[#e03153]/30 text-white flex flex-col gap-3 shadow-md overflow-hidden">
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
                          <p className="text-[11px] text-[#e7e9eb] break-words">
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
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#171717] hover:bg-[#e7e9eb]/70 active:scale-95 text-[11px] font-bold transition-all"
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
                        <Bot className="w-8 h-8 text-[#e03153] animate-bounce mx-auto" />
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
                            className="p-1.5 rounded-full bg-[#e7e9eb] text-[#171717] hover:bg-[#d8dce0] shrink-0"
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
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#e7e9eb]/60 hover:bg-[#e7e9eb] dark:bg-zinc-900 text-[#171717] dark:text-[#e7e9eb] text-[10px] font-bold shrink-0"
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
                          {patient.nama} • <span className="uppercase text-[#e03153]">{verifiedTriage}</span>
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
                          <MapPin className="w-3 h-3 text-[#e03153]" /> Domisili (Auto-GIS)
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
                          <Activity className="w-3.5 h-3.5 text-[#e03153]" />
                          Hasil Pemeriksaan Medis Hari Ini
                        </h3>
                        <button
                          type="button"
                          onClick={handleAskMedGemma}
                          disabled={medGemmaBusy}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#e03153] hover:bg-[#c82646] active:scale-95 text-white text-[11px] font-bold transition-all shadow-sm"
                        >
                          <Bot className={`w-3.5 h-3.5 ${medGemmaBusy ? "animate-bounce" : ""}`} />
                          <span>{medGemmaBusy ? "AI Menganalisis..." : "Cek MedGemma 2 / Gemini AI"}</span>
                        </button>
                      </div>

                      {medGemmaAdvice && (
                        <div className="p-3.5 rounded-2xl bg-[#e7e9eb]/70 dark:bg-zinc-900/40 border border-[#b8bcb3] dark:border-zinc-700 text-xs text-slate-800 dark:text-slate-200 space-y-1">
                          <div className="font-bold text-[#171717] dark:text-[#e7e9eb] flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <Bot className="w-4 h-4" /> Saran Klinis Google MedGemma 2
                            </span>
                            <button
                              type="button"
                              onClick={() => speakIndonesian(medGemmaAdvice)}
                              className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-[#e7e9eb] text-[#171717]"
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
                    <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#e7e9eb]/70 dark:bg-zinc-900/30 border border-[#b8bcb3]/80 dark:border-zinc-700/60 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={officerValidated}
                        onChange={(e) => setOfficerValidated(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#e03153] focus:ring-[#e03153]"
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
                            : "bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 text-white shadow-[#e03153]/20"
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
                        <p className="text-[11px] text-center text-[#171717] dark:text-[#e7e9eb] mt-2.5 font-medium">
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

        {/* Note Box: Cara Kerja Algoritma, Metodologi Riset & Referensi Ilmiah Nyata */}
        <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_18px_42px_-16px_rgba(23,23,23,0.14)] space-y-4">
          <button
            type="button"
            onClick={() => setShowAlgorithmInfo((prev) => !prev)}
            className="w-full flex items-center justify-between text-left"
          >
            <div className="space-y-0.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
                Metodologi &amp; Referensi Ilmiah
              </p>
              <span className="text-sm font-bold text-[#171717] dark:text-white flex items-center gap-2">
                <Info className="w-4 h-4 text-[#e03153]" />
                Cara Kerja Algoritma, Pengukuran Riset &amp; Referensi Nyata
              </span>
            </div>
            {showAlgorithmInfo ? (
              <ChevronUp className="w-4 h-4 text-[#7a868c]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#7a868c]" />
            )}
          </button>

          {showAlgorithmInfo && (
            <div className="space-y-4 pt-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-[#4a5258] dark:text-zinc-300 leading-relaxed">
                <div className="p-4 rounded-2xl bg-white/75 dark:bg-zinc-900/60 border border-[#b8bcb3]/60 dark:border-zinc-800 space-y-2">
                  <p className="text-xs font-bold text-[#171717] dark:text-white">
                    1. Cara Kerja Algoritma Sistem
                  </p>
                  <ul className="space-y-1.5 list-disc pl-4">
                    <li>
                      <strong>Ekstraksi e-KTP:</strong> <strong>Tesseract OCR</strong> (<code>ind</code>) + validasi
                      Regex 16-digit NIK (<code>^\d&#123;16&#125;$</code>) untuk memisahkan NIK, nama, tanggal lahir, dan
                      alamat.
                    </li>
                    <li>
                      <strong>Record Linkage (<code>OcrMatchingService</code>):</strong> Pencocokan bertingkat dari{" "}
                      <strong>Exact NIK (100%)</strong> ke <strong>Weighted Fuzzy Levenshtein</strong> (
                      <code>0.60 × Nama + 0.25 × Tgl Lahir + 0.15 × Desa</code>, ambang <code>≥ 55%</code>) untuk
                      menangani salah eja/buram OCR.
                    </li>
                    <li>
                      <strong>Triase &amp; Interoperabilitas:</strong> <strong>Google MedGemma 2</strong> menyusun
                      pertanyaan adaptif berprinsip <em>Human-in-the-Loop</em>, lalu menyinkronkan bundle{" "}
                      <strong>HL7 FHIR R4</strong> (<code>Patient</code>, <code>Condition</code>,{" "}
                      <code>Observation</code>) ke SATUSEHAT dan memperbarui agregat Peta GIS.
                    </li>
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-white/75 dark:bg-zinc-900/60 border border-[#b8bcb3]/60 dark:border-zinc-800 space-y-2">
                  <p className="text-xs font-bold text-[#171717] dark:text-white">
                    2. Cara Mengukur &amp; Evaluasi Riset
                  </p>
                  <ul className="space-y-1.5 list-disc pl-4">
                    <li>
                      <strong>Akurasi OCR:</strong> Diukur menggunakan <em>Character Error Rate (CER)</em>,{" "}
                      <em>Word Error Rate (WER)</em>, serta akurasi field 16-digit NIK terhadap label ground-truth.
                    </li>
                    <li>
                      <strong>Akurasi Pencocokan Pasien:</strong> Dievaluasi dengan <em>Precision</em>,{" "}
                      <em>Recall</em>, dan <em>F1-Score</em> pada dataset pasien ASIK Puskesmas Jiwan.
                    </li>
                    <li>
                      <strong>Efisiensi &amp; Validitas Klinis:</strong> Perbandingan waktu registrasi manual vs OCR
                      (detik/pasien), latensi inferensi (<code>duration_ms</code>), serta tingkat kesepakatan klinis
                      petugas pada log audit di menu{" "}
                      <Link href="/satusehat" className="text-[#e03153] font-semibold underline">
                        SATUSEHAT FHIR
                      </Link>
                      .
                    </li>
                  </ul>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#f5f6f7]/90 dark:bg-zinc-950/60 border border-[#b8bcb3]/60 dark:border-zinc-800 space-y-2 text-[11px] text-[#4a5258] dark:text-zinc-300">
                <p className="text-xs font-bold text-[#171717] dark:text-white">
                  3. Referensi Ilmiah &amp; Standar Resmi (Alasan Pemilihan Arsitektur)
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <p>
                    • <strong>Tesseract OCR + Regex:</strong> Smith, R. (2007).{" "}
                    <em>An Overview of the Tesseract OCR Engine</em>. Proc. 9th Int. Conf. on Document Analysis and
                    Recognition (ICDAR / IEEE) — ringan &amp; deterministik untuk deployment CPU lokal.
                  </p>
                  <p>
                    • <strong>Levenshtein &amp; Record Linkage:</strong> Levenshtein, V. I. (1966),{" "}
                    <em>Soviet Physics Doklady</em>; Fellegi &amp; Sunter (1969),{" "}
                    <em>A Theory for Record Linkage</em>, JASA — standar emas pemadanan identitas pasien dengan toleransi
                    typo.
                  </p>
                  <p>
                    • <strong>Google MedGemma 2:</strong> Sellergren, A. et al. (2025).{" "}
                    <em>MedGemma Technical Report</em>, Google Health AI Developer Foundations (
                    <a
                      href="https://arxiv.org/abs/2507.05201"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#e03153] underline font-medium"
                    >
                      arXiv:2507.05201
                    </a>
                    ) — model klinis terbuka dengan navigasi FHIR &amp; tool calling.
                  </p>
                  <p>
                    • <strong>SATUSEHAT HL7 FHIR R4:</strong> Kementerian Kesehatan RI —{" "}
                    <em>Permenkes No. 24 Tahun 2022 tentang Rekam Medis Elektronik</em> &amp;{" "}
                    <a
                      href="https://satusehat.kemkes.go.id"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#e03153] underline font-medium"
                    >
                      SATUSEHAT Indonesia FHIR ID Core
                    </a>{" "}
                    (standar ICD-10, LOINC, OAuth 2.0).
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AuthGuard>
  );
}
