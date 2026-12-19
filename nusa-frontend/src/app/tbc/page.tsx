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
  Flame,
  Cpu,
  Trash2,
  Database,
  ZoomIn,
  Search,
  UserCheck,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import { notifyIsland } from "@/lib/island";
import { useAuth } from "@/lib/auth";
import { CustomSelect } from "@/components/CustomSelect";
import {
  XrayHeatmapOverlay,
  XrayStructuredReport,
  XrayDetail,
  XrayZoomModal,
  AiUsageInfo,
  AiQuotaStrip,
  TbcWorkflowDisclaimer,
  compressImageForAi,
} from "@/components/tbc/XrayAnalysisReport";

interface VillageTbStat {
  village_id: number;
  name: string;
  lat: number;
  lng: number;
  toraks_total: number;
  toraks_suspect: number;
  tatalaksana_tb_risk: number;
  tatalaksana_tb_belum: number;
  total_tb_burden: number;
}

interface TbcSummary {
  total_scanned: number;
  suspect_or_active: number;
  normal: number;
  tatalaksana_tb_risk?: number;
  tatalaksana_tb_belum?: number;
}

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
  findings_json?: string[];
  ai_findings?: string[];
  xray_detail_json?: XrayDetail | null;
  xray_image_url?: string | null;
  recommendation: string;
  satusehat_status: string;
  doctor_feedback?: string | null;
  doctor_corrected_result?: string | null;
  doctor_notes?: string | null;
  verified_by?: string | null;
  created_at?: string;
}

interface VerificationStats {
  pending: number;
  sesuai: number;
  belum_sesuai: number;
  pendapat_kedua: number;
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
  const { user } = useAuth();
  const isDokterParu = user?.role === "dokter_paru";
  const [activeTbcTab, setActiveTbcTab] = useState<"scan" | "heatmap" | "riwayat" | "metodologi">("scan");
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
  const [scanError, setScanError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzePct, setAnalyzePct] = useState(0);

  useEffect(() => {
    if (!isAnalyzing) {
      setAnalyzePct(0);
      return;
    }
    setAnalyzePct(25);
    const t1 = setTimeout(() => setAnalyzePct(58), 900);
    const t2 = setTimeout(() => setAnalyzePct(85), 2200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isAnalyzing]);
  const [latestResult, setLatestResult] = useState<TbcRecord | null>(null);
  const [records, setRecords] = useState<TbcRecord[]>([]);
  const [villageStats, setVillageStats] = useState<VillageTbStat[]>([]);
  const [summary, setSummary] = useState<TbcSummary | null>(null);
  const [medgemmaLoading, setMedgemmaLoading] = useState(false);
  const [medgemmaAnalysis, setMedgemmaAnalysis] = useState<string | null>(null);
  const [analysisSource, setAnalysisSource] = useState<"Gemini AI" | "MedGemma 2">("Gemini AI");
  const [showXrayHeatmap, setShowXrayHeatmap] = useState(false);
  const [patientAiAdvice, setPatientAiAdvice] = useState<string | null>(null);
  const [patientAiBusy, setPatientAiBusy] = useState(false);
  const [isSavingResult, setIsSavingResult] = useState(false);
  const [isSavedResult, setIsSavedResult] = useState(false);
  const [deletingTbcId, setDeletingTbcId] = useState<number | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>("image/jpeg");
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const [doctorNotes, setDoctorNotes] = useState("");
  const [doctorCorrectedResult, setDoctorCorrectedResult] = useState("");
  const [feedbackSavedMsg, setFeedbackSavedMsg] = useState<string | null>(null);
  const [followUpAction, setFollowUpAction] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [queueFilter, setQueueFilter] = useState<"all" | "pending" | "sesuai" | "belum_sesuai" | "pendapat_kedua">("pending");
  const [queueSearch, setQueueSearch] = useState("");
  const [verificationStats, setVerificationStats] = useState<VerificationStats | null>(null);
  const [draftLoaded, setDraftLoaded] = useState(false);

  // Restore in-progress TBC work across navigation (e.g. checking /gis and coming back)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("nusa_tbc_draft_v1");
      if (raw) {
        const d = JSON.parse(raw);
        if (d.activeTbcTab) setActiveTbcTab(d.activeTbcTab);
        if (typeof d.patientName === "string") setPatientName(d.patientName);
        if (typeof d.nik === "string") setNik(d.nik);
        if (typeof d.age === "string") setAge(d.age);
        if (typeof d.kecamatan === "string") setKecamatan(d.kecamatan);
        if (typeof d.desa === "string") setDesa(d.desa);
        if (typeof d.batuk === "boolean") setBatuk(d.batuk);
        if (typeof d.demam === "boolean") setDemam(d.demam);
        if (typeof d.bbTurun === "boolean") setBbTurun(d.bbTurun);
        if (d.latestResult) setLatestResult(d.latestResult);
        if (typeof d.patientAiAdvice === "string") setPatientAiAdvice(d.patientAiAdvice);
        if (typeof d.isSavedResult === "boolean") setIsSavedResult(d.isSavedResult);
        if (typeof d.showXrayHeatmap === "boolean") setShowXrayHeatmap(d.showXrayHeatmap);
        if (typeof d.previewUrl === "string" && d.previewUrl.length < 1500000) setPreviewUrl(d.previewUrl);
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
        "nusa_tbc_draft_v1",
        JSON.stringify({
          activeTbcTab,
          patientName,
          nik,
          age,
          kecamatan,
          desa,
          batuk,
          demam,
          bbTurun,
          latestResult,
          patientAiAdvice,
          isSavedResult,
          showXrayHeatmap,
          previewUrl: previewUrl && previewUrl.length < 1500000 ? previewUrl : null,
        })
      );
    } catch {
      // ignore storage quota
    }
  }, [
    draftLoaded,
    activeTbcTab,
    patientName,
    nik,
    age,
    kecamatan,
    desa,
    batuk,
    demam,
    bbTurun,
    latestResult,
    patientAiAdvice,
    isSavedResult,
    showXrayHeatmap,
    previewUrl,
  ]);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [aiUsage, setAiUsage] = useState<AiUsageInfo | null>(null);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = setTimeout(() => setCooldownSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldownSec]);

  const canDelete = user?.role === "admin" || user?.role === "nakes";
  const visibleRecords = isDokterParu ? records.filter((r) => Boolean(r.xray_image_url)) : records;

  const selectPatientRecord = (r: TbcRecord) => {
    setLatestResult(r);
    setIsSavedResult(true);
    setPreviewUrl(r.xray_image_url || null);
    setShowXrayHeatmap(true);
    setDoctorNotes(r.doctor_notes || "");
    setDoctorCorrectedResult(r.doctor_corrected_result || "");
    setFeedbackSavedMsg(null);
    setFollowUpAction(null);
    setPatientAiAdvice(null);
  };

  const loadRecords = (autoSelectPending = false) => {
    fetchApi<{
      data: TbcRecord[];
      by_village?: VillageTbStat[];
      summary?: TbcSummary;
      verification_stats?: VerificationStats;
    }>("/tbc").then((res) => {
      if (res?.data) {
        setRecords(res.data);
        if (autoSelectPending) {
          const pool = user?.role === "dokter_paru" ? res.data.filter((x) => Boolean(x.xray_image_url)) : res.data;
          if (pool.length > 0) {
            const firstPending = pool.find((x) => !x.doctor_feedback) || pool[0];
            selectPatientRecord(firstPending);
          }
        }
      }
      if (res?.by_village) {
        setVillageStats(res.by_village);
      }
      if (res?.summary) {
        setSummary(res.summary);
      }
      if (res?.verification_stats) {
        setVerificationStats(res.verification_stats);
      }
    });
  };

  const handleClusterAnalysis = async (engine: "gemini" | "medgemma") => {
    setMedgemmaLoading(true);
    setMedgemmaAnalysis(null);
    setAnalysisSource(engine === "gemini" ? "Gemini AI" : "MedGemma 2");
    try {
      const topVillages = villageStats
        .filter((v) => v.total_tb_burden > 0)
        .slice(0, 5)
        .map((v) => `${v.name}: ${v.total_tb_burden} kasus (Toraks Suspek=${v.toraks_suspect}, ASIK TB Risiko=${v.tatalaksana_tb_risk}, Belum Tatalaksana=${v.tatalaksana_tb_belum})`)
        .join("; ");
      const prompt = `Analisis epidemiologi Heatmap TBC Puskesmas Jiwan (14 Desa). Ringkasan: Total Scan Toraks=${summary?.total_scanned ?? 0}, Suspek/Aktif=${summary?.suspect_or_active ?? 0}, Faktor Risiko TB Mandiri ASIK=${summary?.tatalaksana_tb_risk ?? 0} (Belum Tatalaksana=${summary?.tatalaksana_tb_belum ?? 0}). Klaster tertinggi: ${topVillages || "Belum ada kasus"}. Berikan 3 rekomendasi prioritas pelacakan kontak & tatalaksana TB Kemenkes.`;
      const endpoint = engine === "gemini" ? "/tbc/analyze-cluster" : "/medgemma/analyze";
      const res = await fetchApi<{
        analysis?: string;
        reply?: string;
        message?: string;
        result?: { answer?: string; error?: string };
      }>(endpoint, {
        method: "POST",
        body: JSON.stringify({ prompt, village: "Jiwan" }),
      });
      setMedgemmaAnalysis(
        res?.result?.answer ||
          res?.result?.error ||
          res?.analysis ||
          res?.reply ||
          res?.message ||
          `Analisis ${engine === "gemini" ? "Gemini AI" : "MedGemma 2"} selesai.`
      );
    } catch {
      setMedgemmaAnalysis(`Gagal menghubungi ${engine === "gemini" ? "Gemini AI" : "MedGemma 2"}. Pastikan layanan aktif.`);
    } finally {
      setMedgemmaLoading(false);
    }
  };

  useEffect(() => {
    loadRecords(user?.role === "dokter_paru");
  }, [user?.role]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setScanError("Ukuran foto maksimal 5 MB (format JPG/PNG). Silakan pilih file yang lebih kecil.");
      return;
    }
    setScanError(null);
    setPreviewUrl(URL.createObjectURL(file));
    try {
      const compressed = await compressImageForAi(file);
      setImageBase64(compressed.base64);
      setImageMime(compressed.mime);
    } catch {
      setImageMime(file.type || "image/jpeg");
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === "string" ? reader.result : "";
        const base64 = result.includes(",") ? result.split(",")[1] : result;
        setImageBase64(base64 || null);
      };
      reader.readAsDataURL(file);
    }
  };

  const runPatientClinicalAi = async (
    record: TbcRecord,
    engine: "gemini" | "medgemma" = "gemini"
  ) => {
    if (record.toraks_result.toLowerCase().includes("bukan foto rontgen")) {
      setPatientAiAdvice("Foto yang diunggah bukan foto rontgen (X-Ray) paru-paru. Mohon unggah foto rontgen toraks PA/AP yang valid.");
      setPatientAiBusy(false);
      return;
    }
    setPatientAiBusy(true);
    const gejalaList = [
      batuk ? "Batuk >= 2 Minggu (Ya)" : "Batuk >= 2 Minggu (Tidak)",
      demam ? "Demam / Keringat Malam (Ya)" : "Demam / Keringat Malam (Tidak)",
      bbTurun ? "Berat Badan Turun (Ya)" : "Berat Badan Turun (Tidak)",
    ].join(", ");
    const prompt = `Pasien TBC: ${record.patient_name} (Usia ${age} thn, Desa ${desa}, ${kecamatan}). Hasil Foto Toraks AI: ${record.toraks_result} (Skor ${record.ai_confidence}%). Kesimpulan Radiologi: ${record.xray_detail_json?.kesimpulan_klinis || "-"}. Skoring Gejala Klinis: ${gejalaList}. Berikan analisis klinis radiologi (lokasi lesi, infiltrat/kavitas/efusi/fibrosis) & langkah tatalaksana/rujukan TCM GeneXpert sesuai pedoman Kemenkes RI dalam Bahasa Indonesia yang rapi tanpa simbol LaTeX.`;
    const endpoint = engine === "gemini" ? "/tbc/analyze-cluster" : "/medgemma/analyze";
    const aiRes = await fetchApi<{
      analysis?: string;
      reply?: string;
      message?: string;
      result?: { answer?: string; error?: string };
    }>(endpoint, {
      method: "POST",
      body: JSON.stringify({ prompt, village: desa || "Jiwan" }),
    });
    setPatientAiAdvice(
      aiRes?.result?.answer ||
        aiRes?.result?.error ||
        aiRes?.analysis ||
        aiRes?.reply ||
        aiRes?.message ||
        "Analisis AI selesai."
    );
    setPatientAiBusy(false);
  };

  const handleAnalyzeToraks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldownSec > 0) return;
    if (!imageBase64) {
      setScanError("Wajib mengunggah foto rontgen (X-Ray) toraks asli terlebih dahulu.");
      return;
    }
    setScanError(null);
    setIsAnalyzing(true);
    setLatestResult(null);
    setShowXrayHeatmap(false);
    setPatientAiAdvice(null);
    setIsSavedResult(false);
    setFeedbackSavedMsg(null);
    setFollowUpAction(null);
    setDoctorNotes("");
    setDoctorCorrectedResult("");

    const res = await fetchApi<{ data?: TbcRecord; ai_usage?: AiUsageInfo; message?: string }>("/tbc/scan-toraks", {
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
        preview_only: true,
        image_base64: imageBase64,
        image_mime: imageMime,
      }),
    });

    setIsAnalyzing(false);
    if (res?.ai_usage) {
      setAiUsage(res.ai_usage);
    }
    setCooldownSec(res?.ai_usage?.limits?.cooldown_seconds ?? 10);
    if (res?.data) {
      setLatestResult(res.data);
      setShowXrayHeatmap(true);
      notifyIsland({
        status: res.data.toraks_result.toLowerCase().includes("bukan foto rontgen") ? "error" : "success",
        title: res.data.toraks_result.toLowerCase().includes("bukan foto rontgen")
          ? "Foto X-Ray Ditolak"
          : "Analisis Foto Toraks Selesai",
        message: `${res.data.patient_name} • ${res.data.toraks_result} (${res.data.ai_confidence}%)`,
        important: true,
        href: "/tbc",
      });
      runPatientClinicalAi(res.data, "gemini");
    } else {
      const errMsg = res?.message || "Gagal menganalisis foto X-Ray. Silakan coba lagi.";
      setScanError(errMsg);
      notifyIsland({
        status: "error",
        title: "Analisis X-Ray Gagal",
        message: errMsg,
        important: true,
        href: "/tbc",
      });
    }
  };

  const handleSaveToraksResult = async () => {
    if (!latestResult || isSavingResult || isSavedResult || !imageBase64) return;
    setIsSavingResult(true);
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
        preview_only: false,
        ...(patientAiAdvice ? { ai_clinical_analysis: patientAiAdvice } : {}),
        image_base64: imageBase64,
        image_mime: imageMime,
      }),
    });
    setIsSavingResult(false);
    if (res?.data) {
      setLatestResult(res.data);
      setIsSavedResult(true);
      notifyIsland({
        status: "success",
        title: "Terkirim ke Dokter Paru",
        message: `${res.data.patient_name} • Masuk antrean verifikasi & Peta GIS`,
        important: true,
        href: "/tbc",
      });
      loadRecords();
    }
  };

  const handleDoctorFeedback = async (feedback: "sesuai" | "belum_sesuai" | "pendapat_kedua") => {
    if (!latestResult || feedbackBusy) return;
    setFeedbackBusy(true);
    setFeedbackSavedMsg(null);
    setFollowUpAction(null);
    let targetId = latestResult.id;

    if (!targetId || targetId === 0) {
      const saveRes = await fetchApi<{ data: TbcRecord }>("/tbc/scan-toraks", {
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
          preview_only: false,
          ...(imageBase64 ? { image_base64: imageBase64, image_mime: imageMime } : {}),
        }),
      });
      if (saveRes?.data) {
        targetId = saveRes.data.id;
        setLatestResult(saveRes.data);
        setIsSavedResult(true);
      }
    }

    if (targetId && targetId > 0) {
      const fbRes = await fetchApi<{ data: TbcRecord; message?: string; follow_up_action?: string }>(
        `/tbc/${targetId}/feedback`,
        {
          method: "POST",
          body: JSON.stringify({
            doctor_feedback: feedback,
            doctor_notes: doctorNotes || null,
            doctor_corrected_result: feedback === "belum_sesuai" ? doctorCorrectedResult || null : null,
          }),
        }
      );
      if (fbRes?.data) {
        setLatestResult(fbRes.data);
        setFeedbackSavedMsg(fbRes.message || "Verifikasi Dokter Paru berhasil disimpan.");
        notifyIsland({
          status: "success",
          title: "Verifikasi Dokter Paru",
          message: `${fbRes.data.patient_name} • ${feedback === "sesuai" ? "Terverifikasi sesuai" : "Perlu tinjauan ulang"}`,
          important: true,
          href: "/tbc",
        });
        if (fbRes.follow_up_action) {
          setFollowUpAction(fbRes.follow_up_action);
        }
        loadRecords();
      } else {
        notifyIsland({
          status: "error",
          title: "Verifikasi Gagal",
          message: "Gagal menyimpan verifikasi Dokter Paru.",
          important: true,
        });
      }
    }
    setFeedbackBusy(false);
  };

  const handleDeleteTbc = async (id: number) => {
    setDeletingTbcId(id);
    await fetchApi(`/tbc/${id}`, { method: "DELETE" });
    setDeletingTbcId(null);
    loadRecords();
  };

  return (
    <AuthGuard>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header (Liquid Glass) */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-6 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_18px_42px_-16px_rgba(23,23,23,0.14)]">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153] mb-1">
            Program Prioritas Dinas Kesehatan • Surveilans TBC
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#171717] dark:text-white">
            Skrining TBC &amp; Scan Foto Toraks (X-Ray)
          </h1>
          <p className="text-xs text-[#7a868c] dark:text-zinc-400 mt-1 max-w-2xl">
            Pembacaan radiologi Hybrid CNN DenseNet121 × MedGemma 2, verifikasi Dokter Spesialis Paru, dan pemetaan klaster GIS Kab. Madiun.
          </p>
        </div>

        <Link
          href="/gis"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#171717] hover:bg-[#2a2c30] text-white font-bold text-xs transition-all shadow-sm shrink-0 self-start md:self-auto"
        >
          <MapPin className="w-4 h-4 text-[#e03153]" />
          <span>Peta Sebaran TBC</span>
        </Link>
      </div>

      {/* Liquid Glass Segmented Sub-Pages */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl backdrop-blur-xl bg-white/70 dark:bg-zinc-900/70 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)] w-fit">
        {[
          {
            id: "scan" as const,
            label: isDokterParu ? "1. Antrean & Verifikasi X-Ray" : "1. Scan & Analisis X-Ray",
          },
          { id: "heatmap" as const, label: "2. Heatmap 14 Desa" },
          { id: "riwayat" as const, label: `3. Riwayat Scan (${records.length})` },
          { id: "metodologi" as const, label: "4. Metodologi & Benchmark" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTbcTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTbcTab === tab.id
                ? "bg-[#171717] text-white shadow-sm dark:bg-white dark:text-[#171717]"
                : "text-[#7a868c] hover:text-[#171717] dark:text-zinc-400 dark:hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTbcTab === "scan" && (
      <>
      {/* Antrean Pasien Mobil Rontgen (Khusus Dokter Paru & Monitoring Admin/Kemenkes) */}
      {user?.role !== "nakes" && (
      <div className="p-5 rounded-2xl liquid-glass border border-[#b8bcb3]/80 dark:border-zinc-700/60 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#e03153]" />
              Antrean Pasien Mobil Rontgen &amp; Skrining TBC ({records.length} Pasien)
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isDokterParu
                ? "Klik pasien di bawah untuk membuka Preview & Zoom X-Ray, membaca hasil AI, dan verifikasi Sesuai / Belum Sesuai ke Peta GIS."
                : "Setiap hasil scan dari Mobil Rontgen otomatis masuk ke antrean ini untuk diverifikasi Dokter Paru di RS."}
            </p>
          </div>
          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queueSearch}
              onChange={(e) => setQueueSearch(e.target.value)}
              placeholder="Cari nama, NIK, atau desa..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {(
            [
              {
                id: "pending",
                label: `Menunggu Verifikasi (${visibleRecords.filter((r) => !r.doctor_feedback).length})`,
              },
              { id: "all", label: `Semua (${visibleRecords.length})` },
              {
                id: "sesuai",
                label: `Sesuai (${visibleRecords.filter((r) => r.doctor_feedback === "sesuai" || r.doctor_feedback === "setuju").length})`,
              },
              {
                id: "belum_sesuai",
                label: `Belum Sesuai (${visibleRecords.filter((r) => r.doctor_feedback === "belum_sesuai" || r.doctor_feedback === "tidak_setuju").length})`,
              },
              {
                id: "pendapat_kedua",
                label: `Pendapat Kedua (${visibleRecords.filter((r) => r.doctor_feedback === "pendapat_kedua").length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setQueueFilter(tab.id)}
              className={`px-3 py-1 rounded-full font-bold border transition-colors ${
                queueFilter === tab.id
                  ? "bg-[#e03153] text-white border-[#e03153]"
                  : "bg-white/80 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#e03153]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {visibleRecords.length === 0 ? (
            <div className="w-full py-4 text-center text-xs text-slate-500 dark:text-slate-400">
              {isDokterParu
                ? "Belum ada pasien dengan foto X-Ray yang diunggah oleh Petugas Mobil Rontgen."
                : "Belum ada data antrean pasien."}
            </div>
          ) : (
            visibleRecords
            .filter((r) => {
              const fb = r.doctor_feedback === "setuju" ? "sesuai" : r.doctor_feedback === "tidak_setuju" ? "belum_sesuai" : r.doctor_feedback;
              if (queueFilter === "pending" && fb) return false;
              if (queueFilter !== "all" && queueFilter !== "pending" && fb !== queueFilter) return false;
              if (queueSearch.trim()) {
                const q = queueSearch.toLowerCase();
                return (
                  r.patient_name.toLowerCase().includes(q) ||
                  (r.nik || "").toLowerCase().includes(q) ||
                  (r.desa || "").toLowerCase().includes(q) ||
                  r.kecamatan.toLowerCase().includes(q)
                );
              }
              return true;
            })
            .slice(0, 30)
            .map((r) => {
              const isSelected = latestResult?.id === r.id;
              const fb = r.doctor_feedback === "setuju" ? "sesuai" : r.doctor_feedback === "tidak_setuju" ? "belum_sesuai" : r.doctor_feedback;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => selectPatientRecord(r)}
                  className={`shrink-0 w-56 text-left p-3 rounded-xl border transition-all ${
                    isSelected
                      ? "bg-[#e7e9eb]/60 dark:bg-zinc-900/60 border-[#e03153] ring-2 ring-[#e03153]/30"
                      : "bg-white/85 dark:bg-slate-900/80 border-slate-200 dark:border-slate-700 hover:border-[#e03153]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="font-bold text-xs text-slate-900 dark:text-white truncate">{r.patient_name}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                        fb === "sesuai"
                          ? "bg-emerald-100 text-emerald-800"
                          : fb === "belum_sesuai"
                            ? "bg-rose-100 text-rose-800"
                            : fb === "pendapat_kedua"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {fb === "sesuai" ? "Sesuai" : fb === "belum_sesuai" ? "Belum Sesuai" : fb === "pendapat_kedua" ? "Pendapat 2" : "Menunggu"}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {r.desa ? `Desa ${r.desa}, ` : ""}Kec. {r.kecamatan}
                  </p>
                  <p className="text-[10px] font-semibold text-[#171717] dark:text-[#e7e9eb] mt-1 truncate">
                    {r.doctor_corrected_result || r.toraks_result} ({r.ai_confidence}%)
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>
      )}

      {/* Progress Kerja Persentase (%) */}
      {(() => {
        const pct = latestResult
          ? 100
          : isAnalyzing
          ? analyzePct
          : previewUrl
          ? 35
          : 0;
        const label = latestResult
          ? latestResult.doctor_feedback
            ? "100% Selesai — Telah Diverifikasi Dokter Paru"
            : "100% Analisis Selesai — Siap Verifikasi & Peta GIS"
          : isAnalyzing
          ? analyzePct < 50
            ? "Tahap 1/3: Validasi Keaslian Foto X-Ray..."
            : analyzePct < 80
            ? "Tahap 2/3: CNN DenseNet121 & Heatmap Grad-CAM..."
            : "Tahap 3/3: Pembacaan 7 Parameter MedGemma 2..."
          : previewUrl
          ? "Foto Toraks Terpilih — Siap Dianalisis"
          : "Langkah 1: Unggah Foto X-Ray atau Pilih Antrean Pasien";
        return (
          <div className="p-4 rounded-2xl backdrop-blur-xl bg-white/75 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)] space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#171717] dark:text-white">{label}</span>
              <span className="font-mono font-extrabold text-[#e03153] tabular-nums">{pct}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#e7e9eb] dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#171717] via-[#e03153] to-[#e03153] transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })()}

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Upload & Patient Form (Nakes/Admin) OR Patient X-Ray Preview (Dokter Paru) */}
        <form
          onSubmit={handleAnalyzeToraks}
          className="lg:col-span-6 p-6 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-700/60 pb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-[#e03153] dark:text-green-400" />
              {isDokterParu ? "1. Preview & Zoom Foto Toraks Pasien" : "1. Unggah Foto Toraks & Data Klinis"}
            </h2>
            {!isDokterParu && (
              <>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#e7e9eb] hover:bg-[#d8dce0] text-[#171717] font-bold text-xs transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload X-Ray Toraks</span>
                </button>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </>
            )}
          </div>

          {/* X-Ray Preview Box + Grad-CAM Heatmap Overlay + Click to Zoom */}
          <div className="relative h-64 rounded-xl bg-slate-950 border-2 border-dashed border-[#e03153]/50 flex flex-col items-center justify-center overflow-hidden p-3 text-center">
            {previewUrl ? (
              <div
                onClick={() => setZoomOpen(true)}
                className="relative h-full flex items-center justify-center cursor-zoom-in"
                title="Klik untuk Preview & Zoom X-Ray"
              >
                <img src={previewUrl} alt="Preview Foto Toraks" className="max-h-full object-contain rounded" />
                {latestResult && showXrayHeatmap && (
                  <XrayHeatmapOverlay toraksResult={latestResult.toraks_result} xrayDetail={latestResult.xray_detail_json} />
                )}
              </div>
            ) : (
              <div className="space-y-2 text-slate-400">
                <Scan className="w-10 h-10 text-[#e03153] mx-auto" />
                <p className="text-xs font-semibold text-slate-200">Area Citra Foto Toraks (PA / AP)</p>
                <p className="text-[11px] text-slate-400">
                  {isDokterParu
                    ? "Pilih pasien di antrean atas untuk melihat foto X-Ray dan analisis radiologi."
                    : 'Klik "Upload X-Ray Toraks" untuk mengunggah foto rontgen toraks asli (PA / AP)'}
                </p>
              </div>
            )}

            {previewUrl && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="absolute top-2 left-2 z-10 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-900/85 hover:bg-slate-800 text-white border border-white/20 flex items-center gap-1"
              >
                <ZoomIn className="w-3 h-3" />
                <span>Preview &amp; Zoom</span>
              </button>
            )}

            {previewUrl && latestResult && (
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

            {isAnalyzing && (
              <div className="absolute inset-0 bg-slate-950/75 flex flex-col items-center justify-center gap-2 z-20">
                <RefreshCw className="w-8 h-8 text-[#e03153] animate-spin" />
                <span className="text-xs font-mono text-[#e7e9eb]">Menganalisis Infiltrat &amp; Kavitas Paru...</span>
              </div>
            )}
          </div>

          {isDokterParu ? (
            latestResult ? (
              <div className="p-4 rounded-xl bg-[#e7e9eb]/70 dark:bg-zinc-900/30 border border-[#b8bcb3] dark:border-zinc-700 space-y-3 text-xs">
                <p className="font-bold text-slate-900 dark:text-white">
                  Identitas &amp; Gejala Klinis Pasien (Dari Mobil Rontgen)
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <span className="block text-[10px] text-slate-500">Nama Pasien</span>
                    <span className="font-bold text-slate-900 dark:text-white">{latestResult.patient_name}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500">NIK</span>
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {latestResult.nik || "-"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500">Domisili (Desa / Kec.)</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {latestResult.desa ? `Desa ${latestResult.desa}, ` : ""}Kec. {latestResult.kecamatan}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500">Usia</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {latestResult.age ? `${latestResult.age} Tahun` : "-"}
                    </span>
                  </div>
                </div>
                <div className="pt-2 border-t border-[#b8bcb3]/70 dark:border-zinc-700/60 flex flex-wrap gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      latestResult.batuk_2_minggu
                        ? "bg-rose-100 text-rose-800"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    Batuk &ge; 2 Minggu: {latestResult.batuk_2_minggu ? "Ya" : "Tidak"}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      latestResult.demam_keringat_malam
                        ? "bg-rose-100 text-rose-800"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    Demam / Keringat Malam: {latestResult.demam_keringat_malam ? "Ya" : "Tidak"}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      latestResult.berat_badan_turun
                        ? "bg-rose-100 text-rose-800"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    BB Turun: {latestResult.berat_badan_turun ? "Ya" : "Tidak"}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                Pilih pasien dari antrean di atas untuk melihat identitas, foto X-Ray, dan hasil AI.
              </div>
            )
          ) : (
            <>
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
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">NIK</label>
              <input
                type="text"
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Kecamatan (Kab. Madiun)*
              </label>
              <CustomSelect
                value={kecamatan}
                onChange={setKecamatan}
                options={KECAMATAN_MADIUN.map((k) => ({ value: k, label: `Kec. ${k}` }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">Desa</label>
                <input
                  type="text"
                  value={desa}
                  onChange={(e) => setDesa(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">Usia</label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>
          </div>

          {/* Gejala Klinis */}
          <div className="p-3 rounded-xl bg-[#e7e9eb]/70 dark:bg-zinc-900/30 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
            <p className="font-bold text-[#171717] dark:text-green-200 text-[11px]">Skoring Gejala Klinis TBC:</p>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={batuk} onChange={(e) => setBatuk(e.target.checked)} className="accent-[#e03153]" />
                <span>Batuk ≥ 2 Minggu</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={demam} onChange={(e) => setDemam(e.target.checked)} className="accent-[#e03153]" />
                <span>Demam / Keringat Malam</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={bbTurun} onChange={(e) => setBbTurun(e.target.checked)} className="accent-[#e03153]" />
                <span>Berat Badan Turun</span>
              </label>
            </div>
          </div>

          {scanError && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{scanError}</span>
            </div>
          )}

          <AiQuotaStrip aiUsage={aiUsage} cooldownSec={cooldownSec} />

          <button
            type="submit"
            disabled={isAnalyzing || cooldownSec > 0}
            className="w-full py-3 px-4 rounded-xl bg-[#e03153] hover:bg-[#c82646] disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-colors "
          >
            {isAnalyzing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-white/90" />
                <span>Memproses Scan Foto Toraks...</span>
              </>
            ) : cooldownSec > 0 ? (
              <>
                <RefreshCw className="w-4 h-4 text-white/90" />
                <span>Jeda Antrean AI ({cooldownSec} detik)...</span>
              </>
            ) : (
              <>
                <Scan className="w-4 h-4 text-white/90" />
                <span>ANALISIS FOTO TORAKS (AI)</span>
              </>
            )}
          </button>
            </>
          )}
        </form>

        {/* Right: Diagnostic AI Result & SATUSEHAT Sync */}
        <div className="lg:col-span-6 space-y-4">
          <div className="p-6 rounded-2xl liquid-glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-5 lg:max-h-[760px] lg:overflow-y-auto pr-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200/70 dark:border-slate-700/60 pb-3">
              <FileCheck className="w-4 h-4 text-[#e03153] dark:text-green-400" />
              2. Hasil Analisis Foto Toraks &amp; Tindak Lanjut
            </h2>

            {latestResult ? (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-xl border-l-4 ${
                    latestResult.toraks_result === "Normal"
                      ? "bg-[#e7e9eb]/60 border-green-600 dark:bg-zinc-900/40"
                      : "bg-yellow-50 border-yellow-500 dark:bg-yellow-950/30"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Kesimpulan AI Radiologi Toraks
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono bg-[#e03153] text-white/90">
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

                <XrayStructuredReport
                  findings={latestResult.findings_json || latestResult.ai_findings || []}
                  xrayDetail={latestResult.xray_detail_json}
                  compact={false}
                />

                {/* Verifikasi Dokter Paru (Khusus Role Dokter Paru) */}
                {isDokterParu && (
                <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      Verifikasi Dokter Paru / Petugas Medis
                    </span>
                    {latestResult.doctor_feedback && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          latestResult.doctor_feedback === "sesuai" || latestResult.doctor_feedback === "setuju"
                            ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
                            : latestResult.doctor_feedback === "belum_sesuai" || latestResult.doctor_feedback === "tidak_setuju"
                              ? "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200"
                              : "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                        }`}
                      >
                        {latestResult.doctor_feedback === "sesuai" || latestResult.doctor_feedback === "setuju"
                          ? "Sesuai"
                          : latestResult.doctor_feedback === "belum_sesuai" || latestResult.doctor_feedback === "tidak_setuju"
                            ? "Belum Sesuai"
                            : "Minta Pendapat Kedua"}{" "}
                        {latestResult.verified_by ? `• ${latestResult.verified_by}` : ""}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={doctorNotes}
                      onChange={(e) => setDoctorNotes(e.target.value)}
                      placeholder="Catatan klinis dokter / hasil TCM GeneXpert (opsional)..."
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-[11px]"
                    />
                    <CustomSelect
                      value={doctorCorrectedResult}
                      onChange={(val) => setDoctorCorrectedResult(val)}
                      placeholder="Koreksi jika Belum Sesuai (opsional)"
                      options={[
                        { value: "", label: "Koreksi jika Belum Sesuai (opsional)" },
                        { value: "Normal", label: "Koreksi: Normal" },
                        { value: "Suspek TB Paru (Perlu Konfirmasi)", label: "Koreksi: Suspek TB Paru" },
                        { value: "Indikasi TB Paru Aktif", label: "Koreksi: Indikasi TB Paru Aktif" },
                      ]}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={feedbackBusy}
                      onClick={() => handleDoctorFeedback("sesuai")}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors disabled:opacity-50 ${
                        latestResult.doctor_feedback === "sesuai" || latestResult.doctor_feedback === "setuju"
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-white dark:bg-slate-950 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 hover:bg-emerald-50"
                      }`}
                    >
                      Sesuai
                    </button>
                    <button
                      type="button"
                      disabled={feedbackBusy}
                      onClick={() => handleDoctorFeedback("belum_sesuai")}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors disabled:opacity-50 ${
                        latestResult.doctor_feedback === "belum_sesuai" || latestResult.doctor_feedback === "tidak_setuju"
                          ? "bg-rose-600 text-white border-rose-600"
                          : "bg-white dark:bg-slate-950 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700 hover:bg-rose-50"
                      }`}
                    >
                      Belum Sesuai
                    </button>
                    <button
                      type="button"
                      disabled={feedbackBusy}
                      onClick={() => handleDoctorFeedback("pendapat_kedua")}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors disabled:opacity-50 ${
                        latestResult.doctor_feedback === "pendapat_kedua"
                          ? "bg-amber-600 text-white border-amber-600"
                          : "bg-white dark:bg-slate-950 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700 hover:bg-amber-50"
                      }`}
                    >
                      Minta Pendapat Kedua
                    </button>
                  </div>

                  <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 text-[11px] space-y-1">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      Arah Tindak Lanjut &amp; Pemetaan GIS:
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      {followUpAction ||
                        (latestResult.doctor_feedback === "sesuai" || latestResult.doctor_feedback === "setuju"
                          ? "Sesuai AI — Diteruskan ke Poli DOTS / Terapi OAT & dipetakan aktif di Peta GIS Kab. Madiun."
                          : latestResult.doctor_feedback === "belum_sesuai" || latestResult.doctor_feedback === "tidak_setuju"
                            ? "Belum Sesuai AI — Koreksi Dokter Paru disimpan; arahkan ke evaluasi ulang / TCM GeneXpert & sinkron ke Peta GIS."
                            : latestResult.doctor_feedback === "pendapat_kedua"
                              ? "Minta Pendapat Kedua — Dijadwalkan review konsulen paru / foto ulang."
                              : "Pilih 'Sesuai' (teruskan ke DOTS & Peta GIS) atau 'Belum Sesuai' (simpan koreksi dokter & evaluasi ulang).")}
                    </p>
                  </div>

                  {feedbackSavedMsg && (
                    <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">{feedbackSavedMsg}</p>
                  )}
                </div>
                )}

                <div className="p-3.5 rounded-xl bg-[#e7e9eb]/60 dark:bg-zinc-900/40 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#171717] dark:text-white/90">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Rekomendasi Tatalaksana Klinis</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{latestResult.recommendation}</p>
                </div>

                {/* Automatic AI Clinical Analysis (Gemini AI + MedGemma 2) */}
                <div className="p-3.5 rounded-xl bg-[#e7e9eb]/70 dark:bg-zinc-900/30 border border-[#b8bcb3] dark:border-zinc-700 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#171717] dark:text-white/90 flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-[#e03153]" />
                      {isDokterParu ? "Ringkasan Analisis AI (Dari Scan Nakes)" : "Analisis AI (Gejala Klinis + Foto Toraks)"}
                    </span>
                    {!isDokterParu && (
                      <button
                        type="button"
                        disabled={patientAiBusy}
                        onClick={() => runPatientClinicalAi(latestResult, "medgemma")}
                        className="px-2.5 py-1 rounded-lg bg-[#e03153] hover:bg-[#c82646] text-white text-[10px] font-bold disabled:opacity-50"
                      >
                        {patientAiBusy
                          ? "Menganalisis..."
                          : patientAiAdvice
                            ? "Cek Ulang MedGemma 2"
                            : "Cek MedGemma 2"}
                      </button>
                    )}
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 leading-relaxed">
                    {patientAiBusy ? (
                      <p>Menghubungi AI untuk membaca skor gejala &amp; citra toraks...</p>
                    ) : (patientAiAdvice || (isDokterParu ? latestResult.xray_detail_json?.ai_clinical_analysis : null)) ? (
                      (patientAiAdvice || latestResult.xray_detail_json?.ai_clinical_analysis || "")
                        .replace(/\$\\ge\$/g, "≥")
                        .replace(/\\ge/g, "≥")
                        .replace(/\*\s+\*\*/g, "\n• **")
                        .replace(/\s+###\s+/g, "\n### ")
                        .replace(/\s+---\s+/g, "\n")
                        .split("\n")
                        .map((l) => l.trim())
                        .filter(Boolean)
                        .map((line, i) => {
                          if (line.startsWith("###") || line.startsWith("####")) {
                            return (
                              <p key={i} className="font-bold text-[#171717] dark:text-white/90 pt-1">
                                {line.replace(/^#+\s*/, "").replace(/\*\*/g, "")}
                              </p>
                            );
                          }
                          if (line === "---") return null;
                          const normalized = line.startsWith("* ") ? `• ${line.slice(2)}` : line;
                          const parts = normalized.split(/(\*\*[^*]+\*\*)/g);
                          return (
                            <p key={i} className={normalized.startsWith("•") || /^\d+\./.test(normalized) ? "pl-2" : ""}>
                              {parts.map((part, j) =>
                                part.startsWith("**") && part.endsWith("**") ? (
                                  <strong key={j} className="font-semibold text-slate-900 dark:text-white">
                                    {part.slice(2, -2)}
                                  </strong>
                                ) : (
                                  part
                                )
                              )}
                            </p>
                          );
                        })
                    ) : (
                      <p>
                        {isDokterParu
                          ? latestResult.xray_detail_json?.kesimpulan_klinis || latestResult.recommendation
                          : "Analisis AI otomatis sedang disiapkan..."}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px]">
                  {!isDokterParu && !latestResult.toraks_result.toLowerCase().includes("bukan foto rontgen") && (
                    isSavedResult ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Terkirim ke Antrean Dokter Paru &amp; SATUSEHAT (Menunggu Verifikasi)
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSaveToraksResult}
                        disabled={isSavingResult}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors disabled:opacity-50"
                      >
                        <Database className="w-3.5 h-3.5" />
                        <span>{isSavingResult ? "Mengirim ke Dokter Paru..." : "KIRIM DATA KE DOKTER PARU (RS)"}</span>
                      </button>
                    )
                  )}
                  <Link href="/gis" className="font-bold text-[#171717] dark:text-white/90 hover:underline flex items-center gap-1">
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
      </>
      )}

      {/* Heatmap TBC 14 Desa Kec. Jiwan */}
      {activeTbcTab === "heatmap" && (
      <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_18px_42px_-16px_rgba(23,23,23,0.14)] space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-rose-600" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Heatmap TBC 14 Desa • Kec. Jiwan (Data Real)
              </h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              Gabungan data <strong>Scan Toraks TBC</strong> &amp; <strong>Faktor Risiko TB - Mandiri (ASIK)</strong> per desa.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleClusterAnalysis("medgemma")}
              disabled={medgemmaLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#e03153] hover:bg-[#c82646] text-white transition disabled:opacity-60 cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5" />
              {medgemmaLoading && analysisSource === "MedGemma 2" ? "Menganalisis..." : "Cek MedGemma 2"}
            </button>
            <Link
              href="/gis"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#e03153] hover:bg-[#c82646] text-white transition"
            >
              <MapPin className="w-3.5 h-3.5" />
              Peta Spasial GIS
            </Link>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50">
            <span className="text-[11px] text-rose-700 dark:text-rose-300 font-semibold">Faktor Risiko TB (ASIK)</span>
            <p className="text-xl font-extrabold text-rose-900 dark:text-rose-100 mt-0.5">
              {summary?.tatalaksana_tb_risk ?? 0}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50">
            <span className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">Belum Tatalaksana TB</span>
            <p className="text-xl font-extrabold text-amber-900 dark:text-amber-100 mt-0.5">
              {summary?.tatalaksana_tb_belum ?? 0}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#e7e9eb]/60 dark:bg-zinc-900/30 border border-[#b8bcb3] dark:border-zinc-700/50">
            <span className="text-[11px] text-[#171717] dark:text-[#e7e9eb] font-semibold">Total Scan Toraks</span>
            <p className="text-xl font-extrabold text-[#171717] dark:text-[#e7e9eb] mt-0.5">
              {summary?.total_scanned ?? 0}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/50">
            <span className="text-[11px] text-orange-700 dark:text-orange-300 font-semibold">Suspek / TB Aktif</span>
            <p className="text-xl font-extrabold text-orange-900 dark:text-orange-100 mt-0.5">
              {summary?.suspect_or_active ?? 0}
            </p>
          </div>
        </div>

        {/* 14-Desa Heatmap Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {villageStats.map((v) => {
            const burden = v.total_tb_burden;
            const tone =
              burden >= 20
                ? "bg-rose-600 text-white border-rose-700"
                : burden >= 5
                ? "bg-orange-500 text-white border-orange-600"
                : burden >= 1
                ? "bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-900/50 dark:text-amber-100 dark:border-amber-700"
                : "bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-200 dark:border-emerald-900/50";
            return (
              <div
                key={v.village_id}
                className={`p-3 rounded-xl border transition shadow-xs ${tone}`}
                title={`${v.name}: ${burden} kasus (Toraks Suspek: ${v.toraks_suspect}, ASIK TB: ${v.tatalaksana_tb_risk})`}
              >
                <div className="text-[11px] font-bold truncate">{v.name}</div>
                <div className="text-lg font-extrabold mt-1">{burden}</div>
                <div className="text-[10px] opacity-85 mt-0.5">
                  ASIK: {v.tatalaksana_tb_risk} • Toraks: {v.toraks_suspect}
                </div>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-slate-400">
          <span className="font-semibold">Skala Intensitas TBC:</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-emerald-200 border border-emerald-400" /> 0 Kasus
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-amber-300 border border-amber-500" /> 1–4 Kasus
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-orange-500" /> 5–19 Kasus
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-rose-600" /> &ge; 20 Kasus (Klaster Tinggi)
          </span>
        </div>

        {medgemmaAnalysis && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-line">
            <div className="font-bold text-amber-800 dark:text-amber-300 mb-1 flex items-center gap-1.5">
              <Cpu className="w-4 h-4" />
              Rekomendasi {analysisSource} • Klaster TBC Kec. Jiwan
            </div>
            {medgemmaAnalysis}
          </div>
        )}
      </div>
      )}

      {/* Live History Table */}
      {activeTbcTab === "riwayat" && (
      <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_18px_42px_-16px_rgba(23,23,23,0.14)] space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Riwayat Hasil Scan Toraks TBC (Kabupaten Madiun)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#e7e9eb]/60 dark:bg-zinc-900/60 text-[#171717] dark:text-green-200 font-semibold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-3 px-4">Pasien</th>
                <th className="py-3 px-4">Wilayah</th>
                <th className="py-3 px-4">Hasil Scan Toraks</th>
                <th className="py-3 px-4">Skor AI</th>
                <th className="py-3 px-4">Verifikasi Dokter</th>
                <th className="py-3 px-4">Rekomendasi</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-green-100 dark:divide-green-900/50">
              {visibleRecords.map((r) => (
                <tr key={r.id} className="hover:bg-[#e7e9eb]/70 dark:hover:bg-sky-950/20">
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
                          ? "bg-[#e7e9eb] text-[#171717] dark:bg-zinc-900 dark:text-green-300"
                          : "bg-yellow-100 text-yellow-900 dark:bg-yellow-900/50 dark:text-white/90"
                      }`}
                    >
                      {r.toraks_result}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-[#e03153] dark:text-green-400">
                    {r.ai_confidence}%
                  </td>
                  <td className="py-3 px-4">
                    {r.doctor_feedback ? (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          r.doctor_feedback === "sesuai" || r.doctor_feedback === "setuju"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                            : r.doctor_feedback === "belum_sesuai" || r.doctor_feedback === "tidak_setuju"
                              ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
                        }`}
                      >
                        {r.doctor_feedback === "sesuai" || r.doctor_feedback === "setuju"
                          ? "Sesuai"
                          : r.doctor_feedback === "belum_sesuai" || r.doctor_feedback === "tidak_setuju"
                            ? "Belum Sesuai"
                            : "Pendapat Kedua"}
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">Menunggu</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-md">{r.recommendation}</td>
                  <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        selectPatientRecord(r);
                        setActiveTbcTab("scan");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#e7e9eb]/60 hover:bg-[#e7e9eb] text-[#171717] dark:bg-zinc-900/60 dark:text-white/90 border border-[#b8bcb3] dark:border-zinc-700 text-[10px] font-semibold"
                    >
                      <span>Detail</span>
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteTbc(r.id)}
                        disabled={deletingTbcId === r.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[10px] font-semibold disabled:opacity-50"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{deletingTbcId === r.id ? "..." : "Hapus"}</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Metodologi, Hasil Benchmark Real & Referensi Ilmiah Nyata */}
      {activeTbcTab === "metodologi" && (
        <div className="space-y-6">
          <TbcWorkflowDisclaimer />

          <div className="p-6 rounded-3xl backdrop-blur-2xl bg-white/78 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_18px_42px_-16px_rgba(23,23,23,0.14)] space-y-5">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
                Metodologi Riset &amp; Validasi Klinis
              </p>
              <h2 className="text-lg font-extrabold text-[#171717] dark:text-white">
                Cara Kerja Algoritma Hybrid AI, Hasil Benchmark (89,5% Akurasi) &amp; Referensi Ilmiah
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#4a5258] dark:text-zinc-300 leading-relaxed">
              <div className="p-4 rounded-2xl bg-white/80 dark:bg-zinc-900/60 border border-[#b8bcb3]/60 dark:border-zinc-800 space-y-2">
                <p className="font-bold text-[#171717] dark:text-white">
                  1. Cara Kerja Algoritma Hybrid AI
                </p>
                <ul className="space-y-1.5 list-disc pl-4">
                  <li>
                    <strong>Gatekeeper Citra (MLLM):</strong> Memvalidasi apakah gambar benar-benar foto rontgen dada
                    (PA/AP) dan menolak foto non-rontgen (0% lolos).
                  </li>
                  <li>
                    <strong>CNN DenseNet121 (<code>torchxrayvision</code>):</strong> Menghitung skor patologi paru serta
                    menghasilkan peta panas <strong>Grad-CAM</strong> piksel deterministik (100% identik pada uji 20x
                    scan).
                  </li>
                  <li>
                    <strong>Gemini Vision × MedGemma 2:</strong> Membaca 7 parameter radiologi paru (infiltrat, kavitas,
                    efusi, konsolidasi, fibrosis, milier, lokasi lesi) untuk verifikasi Dokter Spesialis Paru (Sp.P).
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-2xl bg-white/80 dark:bg-zinc-900/60 border border-[#b8bcb3]/60 dark:border-zinc-800 space-y-2">
                <p className="font-bold text-[#171717] dark:text-white">
                  2. Cara Mengukur Riset &amp; Hasil Benchmark Real
                </p>
                <ul className="space-y-1.5 list-disc pl-4">
                  <li>
                    <strong>Dataset Uji Standar:</strong> Diuji langsung pada dataset publik{" "}
                    <strong>ieee8023 CXR</strong> (<em>n = 19</em> foto PA/AP: 9 Tuberculosis + 10 Normal, rata-rata
                    6,42 detik/foto).
                  </li>
                  <li>
                    <strong>Hybrid CNN + MLLM (Aktif):</strong> Akurasi <strong>89,5%</strong>, Sensitivitas{" "}
                    <strong>88,9%</strong>, Spesifisitas <strong>90,0%</strong>, F1-Score <strong>88,9%</strong> (
                    <code>TP=8, TN=9, FP=1, FN=1</code>), lebih tinggi dari CNN tunggal (Akurasi 73,7%, Spesifisitas
                    60,0%).
                  </li>
                  <li>
                    <strong>Metrik Evaluasi:</strong> <em>Confusion Matrix</em> mengacu ambang CAD skrining TBC WHO
                    (Sensitivitas ≥ 90%, Spesifisitas ≥ 70%), uji konsistensi berulang 20x, dan kesepakatan Dokter Paru.
                  </li>
                </ul>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#f5f6f7]/90 dark:bg-zinc-950/60 border border-[#b8bcb3]/60 dark:border-zinc-800 space-y-2 text-xs text-[#4a5258] dark:text-zinc-300">
              <p className="font-bold text-[#171717] dark:text-white">
                3. Referensi Ilmiah &amp; Standar Resmi (Nyata, Dapat Diverifikasi)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11px]">
                <p>
                  • <strong>TorchXRayVision (DenseNet121):</strong> Cohen, J. P. et al. (2022).{" "}
                  <em>TorchXRayVision: A library of chest X-ray datasets and models</em>. PMLR Vol. 172 (MIDL 2022),
                  pp. 231–249 (
                  <a
                    href="https://proceedings.mlr.press/v172/cohen22a.html"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#e03153] underline font-medium"
                  >
                    proceedings.mlr.press/v172/cohen22a.html
                  </a>
                  ).
                </p>
                <p>
                  • <strong>Grad-CAM:</strong> Selvaraju, R. R. et al. (2017).{" "}
                  <em>Grad-CAM: Visual Explanations from Deep Networks via Gradient-based Localization</em>. IEEE ICCV
                  2017.
                </p>
                <p>
                  • <strong>Standar Skrining TBC WHO:</strong> World Health Organization (2021).{" "}
                  <em>WHO Consolidated Guidelines on Tuberculosis: Module 2 — Screening</em> (target CAD skrining TBC:
                  sensitivitas ≥ 90%, spesifisitas ≥ 70%).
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
                  ).
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>

    <XrayZoomModal
      open={zoomOpen}
      onClose={() => setZoomOpen(false)}
      imageUrl={previewUrl}
      patientName={latestResult?.patient_name || patientName}
      toraksResult={latestResult?.toraks_result}
      xrayDetail={latestResult?.xray_detail_json}
      showHeatmap={showXrayHeatmap}
      onToggleHeatmap={() => setShowXrayHeatmap((v) => !v)}
    />
    </AuthGuard>
  );
}
