"use client";

import { useEffect, useRef, useState } from "react";
import { Stethoscope, Upload, Scan, CheckCircle2, RefreshCw, ShieldCheck, AlertTriangle, Bot, ZoomIn, Info, ChevronDown, ChevronUp, Download, PhoneCall, MapPin } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { CustomSelect } from "@/components/CustomSelect";
import { ShaderAnimation } from "@/components/ui/shader-lines";
import { PeelSticker } from "@/components/ui/peel-sticker";
import {
  XrayHeatmapOverlay,
  XrayStructuredReport,
  XrayDetail,
  XrayZoomModal,
  AiUsageInfo,
  AiQuotaStrip,
  TbcWorkflowDisclaimer,
  FormattedClinicalNote,
  compressImageForAi,
} from "@/components/tbc/XrayAnalysisReport";

interface TbcResult {
  id: number;
  patient_name: string;
  kecamatan: string;
  toraks_result: string;
  ai_confidence: number;
  ai_engine?: string;
  findings_json?: string[];
  ai_findings?: string[];
  xray_detail_json?: XrayDetail | null;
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

const CLINICAL_PROMPT_PRESETS = [
  {
    id: "awam",
    label: "Panduan Pasien (Bahasa Mudah Dipahami)",
    instruction:
      "Jelaskan hasil foto rontgen dan gejala dengan bahasa sehari-hari yang tenang, jelas, dan mudah dipahami pasien. Tekankan bahwa TBC dapat sembuh tuntas bila ditangani sejak dini dan berikan langkah praktis menuju Puskesmas terdekat.",
  },
  {
    id: "kemenkes_tcm",
    label: "Fokus Pedoman TBC Kemenkes & Konfirmasi TCM",
    instruction:
      "Arahkan ringkasan sesuai alur penegakan diagnosis TBC Kemenkes RI: korelasi foto toraks dengan gejala, indikasi pemeriksaan dahak TCM (GeneXpert), evaluasi kontak erat serumah, serta rujukan poli DOTS bila positif.",
  },
  {
    id: "risiko_kontak",
    label: "Fokus Gejala & Pencegahan Penularan Rumah Tangga",
    instruction:
      "Fokuskan rekomendasi pada evaluasi tingkat risiko gejala (batuk kronis, demam/keringat malam, berat badan turun), etika batuk, ventilasi rumah, pemakaian masker, serta anjuran skrining anggota keluarga serumah.",
  },
  {
    id: "rujukan_dokter",
    label: "Ringkasan Persiapan Konsultasi Dokter Paru",
    instruction:
      "Susun poin ringkas yang perlu dibawa dan ditanyakan pasien saat berkonsultasi ke Dokter atau Puskesmas: temuan area paru yang perlu dikonfirmasi, riwayat gejala, obat yang sedang diminum, dan rencana tes lanjutan.",
  },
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
  const [scanError, setScanError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzePct, setAnalyzePct] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [showMethodology, setShowMethodology] = useState(false);
  const [showPromptMenu, setShowPromptMenu] = useState(false);
  const [promptPreset, setPromptPreset] = useState("awam");
  const [customClinicalPrompt, setCustomClinicalPrompt] = useState("");

  useEffect(() => {
    if (!isAnalyzing) {
      setAnalyzePct(0);
      return;
    }
    setAnalyzePct(25);
    const t1 = setTimeout(() => setAnalyzePct(58), 900);
    const t2 = setTimeout(() => setAnalyzePct(84), 2200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isAnalyzing]);

  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [showXrayHeatmap, setShowXrayHeatmap] = useState(false);
  const [result, setResult] = useState<TbcResult | null>(null);

  const workProgressPct = result
    ? 100
    : isAnalyzing
    ? analyzePct
    : previewUrl
    ? 35
    : 0;

  const workProgressLabel = result
    ? savedNotice
      ? "Selesai & Terkirim ke Antrean Puskesmas"
      : "Pemeriksaan Selesai — Siap Diunduh / Dikirim"
    : isAnalyzing
    ? analyzePct < 50
      ? "Tahap 1/3: Pemeriksaan Keaslian Foto Rontgen..."
      : analyzePct < 80
      ? "Tahap 2/3: Pemetaan Area Fokus Paru..."
      : "Tahap 3/3: Penyusunan Ringkasan 7 Tanda Paru..."
    : previewUrl
    ? "Foto Toraks Siap — Klik Periksa Foto Toraks"
    : "Langkah 1: Unggah Foto Rontgen Toraks";
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiEngineLabel, setAiEngineLabel] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [aiUsage, setAiUsage] = useState<AiUsageInfo | null>(null);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = setTimeout(() => setCooldownSec((s) => Math.max(0, s - 1)), 1000);
    const handleDownloadPdf = () => {
    if (!result) return;
    const esc = (v: unknown) =>
      String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    const safeMime = imageMime === "image/png" ? "image/png" : "image/jpeg";
    const safeName = esc(result.patient_name);
    const safeNik = esc(nik || "-");
    const safeKec = esc(result.kecamatan);
    const safeResult = esc(result.toraks_result);
    const safeRec = esc(result.recommendation);
    const safeConf = Number.isFinite(Number(result.ai_confidence)) ? Number(result.ai_confidence) : 0;
    const safeB64 = imageBase64 ? imageBase64.replace(/[^A-Za-z0-9+/=]/g, "") : "";
    const safeOverlayB64 = result.xray_detail_json?.gradcam_overlay_base64
      ? result.xray_detail_json.gradcam_overlay_base64.replace(/[^A-Za-z0-9+/=]/g, "")
      : "";
    const isPositiveOrSuspect =
      !result.toraks_result.toLowerCase().includes("normal") &&
      !result.toraks_result.toLowerCase().includes("bukan foto rontgen");
    const findingsList = (result.findings_json || result.ai_findings || [])
      .map((f) => `<li>${esc(f)}</li>`)
      .join("");
    const printedAt = new Date().toLocaleString("id-ID", {
      dateStyle: "full",
      timeStyle: "short",
    });

    const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Hasil Cek Mandiri TBC - ${safeName}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #171717; margin: 32px; line-height: 1.5; }
    .header { border-bottom: 2px solid #e03153; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
    .brand { font-size: 20px; font-weight: 800; color: #171717; }
    .sub { font-size: 12px; color: #7a868c; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: ${isPositiveOrSuspect ? "#ffe4e9" : "#e7e9eb"}; color: ${isPositiveOrSuspect ? "#b81d3b" : "#171717"}; }
    .card { border: 1px solid #d4d7dc; border-radius: 12px; padding: 16px; margin-bottom: 14px; break-inside: avoid; page-break-inside: avoid; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; font-size: 13px; }
    h2 { font-size: 14px; margin: 0 0 8px; color: #171717; text-transform: uppercase; letter-spacing: 0.04em; }
    .alert { background: #fff1f3; border: 1px solid #f5b5c2; border-radius: 12px; padding: 14px; margin-bottom: 14px; font-size: 12.5px; break-inside: avoid; page-break-inside: avoid; }
    .disclaimer { background: #f5f6f7; border: 1px solid #d4d7dc; border-radius: 12px; padding: 14px; font-size: 11.5px; color: #4a5258; break-inside: avoid; page-break-inside: avoid; }
    ul { margin: 6px 0 0 18px; padding: 0; font-size: 12.5px; }
    @media print { body { margin: 18px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">NUSA SEHATI • Dinas Kesehatan Kab. Madiun</div>
      <div class="sub">Laporan Hasil Cek Mandiri Skrining TBC &amp; Foto Toraks (Hybrid AI)</div>
    </div>
    <div class="sub">Dicetak: ${printedAt}</div>
  </div>

  <div class="card">
    <h2>Identitas &amp; Gejala Pasien</h2>
    <div class="grid">
      <div><strong>Nama Lengkap:</strong> ${safeName}</div>
      <div><strong>NIK:</strong> ${safeNik}</div>
      <div><strong>Domisili:</strong> Kec. ${safeKec}, Kab. Madiun</div>
      <div><strong>Gejala:</strong> ${[batuk ? "Batuk ≥ 2 minggu" : "", demam ? "Demam/keringat malam" : "", bbTurun ? "BB turun" : ""].filter(Boolean).join(", ") || "Tidak ada gejala utama"}</div>
    </div>
  </div>

  <div class="card">
    <h2>Hasil Skrining Awal Foto Toraks</h2>
    <p><span class="badge">${safeResult}</span> &nbsp; <strong>Skor Keyakinan AI:</strong> ${safeConf}%</p>
    ${findingsList ? `<ul>${findingsList}</ul>` : ""}
    <p style="font-size:13px; margin-top:10px;"><strong>Rekomendasi Awal:</strong> ${safeRec}</p>
  </div>

  ${(safeB64 || safeOverlayB64) ? `
  <div class="card">
    <h2>Perbandingan Foto Paru: Sebelum &amp; Sesudah Analisis AI (Heatmap)</h2>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:8px;">
      ${safeB64 ? `
      <div style="text-align:center;">
        <div style="position:relative; height:240px; background:#09090b; border-radius:8px; border:1px solid #d4d4d8; overflow:hidden;">
          <img src="data:${safeMime};base64,${safeB64}" alt="Foto Rontgen Sebelum Analisis" style="width:100%; height:100%; object-fit:contain;" />
        </div>
        <div style="font-size:11px; color:#52525b; margin-top:5px;"><strong>1. Sebelum Analisis</strong> — Foto Rontgen Asli</div>
      </div>` : ""}
      ${safeOverlayB64 ? `
      <div style="text-align:center;">
        <div style="position:relative; height:240px; background:#09090b; border-radius:8px; border:1px solid #d4d4d8; overflow:hidden;">
          ${safeB64 ? `<img src="data:${safeMime};base64,${safeB64}" alt="Foto Rontgen Dasar" style="width:100%; height:100%; object-fit:contain;" />` : ""}
          <img src="data:image/png;base64,${safeOverlayB64}" alt="Overlay Heatmap AI" style="position:absolute; inset:0; width:100%; height:100%; object-fit:contain; opacity:0.82;" />
        </div>
        <div style="font-size:11px; color:#52525b; margin-top:5px;"><strong>2. Sesudah Analisis</strong> — Foto + Warna Heatmap AI${typeof result.xray_detail_json?.cnn_tb_score === "number" ? ` (${Number(result.xray_detail_json.cnn_tb_score)}%)` : ""}</div>
      </div>` : ""}
    </div>
    <p style="font-size:11.5px; color:#3f3f46; margin-top:10px; line-height:1.55;">
      <strong>Arti Warna di Foto Anda:</strong> Bagian berwarna <strong>merah/kuning</strong> menandai area foto paru yang paling diperhatikan AI karena tampak lebih berkabut atau lebih putih dibanding paru sehat (hijau). Ini <strong>bukan vonis sakit TBC</strong> — hanya petunjuk awal agar dokter bisa memeriksa lebih cepat. Kepastian tetap lewat <strong>tes dahak gratis (TCM GeneXpert)</strong> di Puskesmas.
    </p>
  </div>` : ""}

  ${isPositiveOrSuspect ? `
  <div class="alert">
    <strong>Tindak Lanjut Segera — Hubungi Tenaga Kesehatan &amp; Puskesmas Terdekat:</strong>
    <ul>
      <li>Bawa hasil cetak PDF ini beserta e-KTP ke <strong>Puskesmas Kec. ${result.kecamatan}</strong> atau <strong>Puskesmas Jiwan Kab. Madiun</strong> untuk pemeriksaan dahak <strong>TCM (GeneXpert)</strong> gratis.</li>
      <li>Gunakan masker medis, jaga ventilasi ruangan, dan hindari kontak erat dengan anak/lansia sebelum konfirmasi dokter.</li>
      <li>Layanan Darurat / Informasi Cepat: <strong>PSC 119 Kab. Madiun</strong> atau loket Poli Paru / DOTS Puskesmas setempat.</li>
    </ul>
  </div>` : ""}

  <div class="disclaimer">
    <strong>Disclaimer Medis Resmi:</strong>
    <ul>
      <li>Hasil analisis AI ini merupakan <strong>alat bantu skrining awal</strong>, bukan diagnosis medis final.</li>
      <li>Kepastian diagnosis Tuberkulosis (TBC) dan pemberian Obat Anti Tuberkulosis (OAT) hanya ditetapkan oleh Dokter setelah pemeriksaan fisik dan tes dahak TCM (GeneXpert) di Puskesmas/RS.</li>
      <li>Dokumen ini bersifat rahasia medis pribadi dan terhubung ke sistem surveilans Dinas Kesehatan Kab. Madiun.</li>
    </ul>
  </div>
  <script>window.onload = function() { setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

    const win = window.open("", "_blank", "width=840,height=900");
    if (win) {
      win.opener = null;
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
  };

  return () => clearTimeout(t);
  }, [cooldownSec]);

  const [isDragging, setIsDragging] = useState(false);

  const processSelectedFile = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      setScanError("Ukuran foto maksimal 5 MB (format JPG/PNG). Silakan pilih file yang lebih kecil.");
      return;
    }
    setScanError(null);
    setPreviewUrl(URL.createObjectURL(file));
    setShowXrayHeatmap(false);
    setResult(null);
    setAiNote(null);
    setSavedNotice(null);
    try {
      const compressed = await compressImageForAi(file);
      setImageBase64(compressed.base64);
      setImageMime(compressed.mime);
    } catch {
      setImageMime(file.type || "image/jpeg");
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === "string" ? reader.result : "";
        const b64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
        setImageBase64(b64 || null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await processSelectedFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      await processSelectedFile(file);
    }
  };

  const runClinicalAi = async (record: TbcResult, engine: "gemini" | "medgemma" = "gemini") => {
    if (record.toraks_result.toLowerCase().includes("bukan foto rontgen")) {
      setAiNote("Foto yang diunggah bukan foto rontgen (X-Ray) paru-paru. Mohon unggah foto rontgen dada PA/AP yang valid.");
      setAiEngineLabel(record.ai_engine || "gemini-vision");
      setAiLoading(false);
      return;
    }
    setAiLoading(true);
    if (engine === "gemini") {
      setAiNote(null);
    }
    const gejalaList =
      [
        batuk ? "Batuk >= 2 minggu" : null,
        demam ? "Demam / keringat malam" : null,
        bbTurun ? "Berat badan turun" : null,
      ]
        .filter(Boolean)
        .join(", ") || "Tidak ada gejala khas";

    const activePreset =
      CLINICAL_PROMPT_PRESETS.find((p) => p.id === promptPreset) || CLINICAL_PROMPT_PRESETS[0];
    const extraInstruction = customClinicalPrompt.trim();
    const medicalGuidance = extraInstruction
      ? `${activePreset.instruction} Fokus tambahan dari pengguna/nakes: ${extraInstruction}`
      : activePreset.instruction;

    const prompt = `Pasien Cek Mandiri TBC: ${record.patient_name} (Kec. ${record.kecamatan}). Hasil Foto Toraks: ${record.toraks_result} (Keyakinan ${record.ai_confidence}%). Kesimpulan Radiologi: ${record.xray_detail_json?.kesimpulan_klinis || "-"}. Gejala Klinis: ${gejalaList}. PANDUAN ARAHAN MEDIS: ${medicalGuidance} Jawab dalam Bahasa Indonesia yang terarah secara medis, mudah dipahami, maksimal 5 poin singkat tanpa simbol LaTeX, dan ingatkan konfirmasi dahak TCM (GeneXpert) serta Dokter Spesialis Paru.`;

    if (engine === "medgemma") {
      const mgRes = await fetchApi<{
        ok?: boolean;
        provider?: string;
        model?: string;
        analysis?: string;
      }>("/tbc/medgemma-opinion", {
        method: "POST",
        body: JSON.stringify({
          prompt,
          ...(imageBase64 ? { image_base64: imageBase64, image_mime: imageMime } : {}),
        }),
      });
      if (mgRes?.analysis) {
        setAiNote(mgRes.analysis);
        setAiEngineLabel(`${mgRes.provider || "ollama"} • ${mgRes.model || "medgemma2"}`);
      }
      setAiLoading(false);
      return;
    }

    const aiRes = await fetchApi<{ analysis?: string; message?: string; provider?: string }>("/tbc/analyze-cluster", {
      method: "POST",
      body: JSON.stringify({ prompt, village: record.kecamatan }),
    });

    setAiNote(aiRes?.analysis || aiRes?.message || record.recommendation);
    setAiEngineLabel(record.ai_engine || aiRes?.provider || "gemini");
    setAiLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim() || cooldownSec > 0) return;
    if (!imageBase64) {
      setScanError("Wajib mengunggah foto rontgen (X-Ray) toraks asli terlebih dahulu.");
      return;
    }
    setScanError(null);
    setIsAnalyzing(true);
    setResult(null);
    setAiNote(null);
    setSavedNotice(null);
    setShowXrayHeatmap(false);

    const res = await fetchApi<{ data?: TbcResult; ai_usage?: AiUsageInfo; message?: string }>("/tbc/scan-toraks", {
      method: "POST",
      body: JSON.stringify({
        nik: nik || null,
        patient_name: patientName,
        kecamatan,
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
      setResult(res.data);
      setShowXrayHeatmap(true);
      runClinicalAi(res.data);
    } else {
      setScanError(res?.message || "Gagal menganalisis foto toraks. Pastikan koneksi AI aktif.");
    }
  };

  const handleSaveToQueue = async () => {
    if (!result || !patientName.trim() || !imageBase64) return;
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
        preview_only: false,
        image_base64: imageBase64,
        image_mime: imageMime,
      }),
    });
    setIsSaving(false);
    if (res?.data) {
      setResult(res.data);
      setSavedNotice("Hasil skrining & foto toraks berhasil diteruskan ke antrean Petugas Puskesmas & Peta GIS.");
    }
  };

  const handleDownloadPdf = () => {
    if (!result) return;
    const esc = (v: unknown) =>
      String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    const safeMime = imageMime === "image/png" ? "image/png" : "image/jpeg";
    const safeName = esc(result.patient_name);
    const safeNik = esc(nik || "-");
    const safeKec = esc(result.kecamatan);
    const safeResult = esc(result.toraks_result);
    const safeRec = esc(result.recommendation);
    const safeConf = Number.isFinite(Number(result.ai_confidence)) ? Number(result.ai_confidence) : 0;
    const safeB64 = imageBase64 ? imageBase64.replace(/[^A-Za-z0-9+/=]/g, "") : "";
    const safeOverlayB64 = result.xray_detail_json?.gradcam_overlay_base64
      ? result.xray_detail_json.gradcam_overlay_base64.replace(/[^A-Za-z0-9+/=]/g, "")
      : "";
    const isPositiveOrSuspect =
      !result.toraks_result.toLowerCase().includes("normal") &&
      !result.toraks_result.toLowerCase().includes("bukan foto rontgen");
    const findingsList = (result.findings_json || result.ai_findings || [])
      .map((f) => `<li>${esc(f)}</li>`)
      .join("");
    const printedAt = new Date().toLocaleString("id-ID", {
      dateStyle: "full",
      timeStyle: "short",
    });

    const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Hasil Cek Mandiri TBC - ${safeName}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #171717; margin: 32px; line-height: 1.5; }
    .header { border-bottom: 2px solid #e03153; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
    .brand { font-size: 20px; font-weight: 800; color: #171717; }
    .sub { font-size: 12px; color: #7a868c; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: ${isPositiveOrSuspect ? "#ffe4e9" : "#e7e9eb"}; color: ${isPositiveOrSuspect ? "#b81d3b" : "#171717"}; }
    .card { border: 1px solid #d4d7dc; border-radius: 12px; padding: 16px; margin-bottom: 14px; break-inside: avoid; page-break-inside: avoid; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; font-size: 13px; }
    h2 { font-size: 14px; margin: 0 0 8px; color: #171717; text-transform: uppercase; letter-spacing: 0.04em; }
    .alert { background: #fff1f3; border: 1px solid #f5b5c2; border-radius: 12px; padding: 14px; margin-bottom: 14px; font-size: 12.5px; break-inside: avoid; page-break-inside: avoid; }
    .disclaimer { background: #f5f6f7; border: 1px solid #d4d7dc; border-radius: 12px; padding: 14px; font-size: 11.5px; color: #4a5258; break-inside: avoid; page-break-inside: avoid; }
    ul { margin: 6px 0 0 18px; padding: 0; font-size: 12.5px; }
    @media print { body { margin: 18px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">NUSA SEHATI • Dinas Kesehatan Kab. Madiun</div>
      <div class="sub">Laporan Hasil Cek Mandiri Skrining TBC &amp; Foto Toraks (Hybrid AI)</div>
    </div>
    <div class="sub">Dicetak: ${printedAt}</div>
  </div>

  <div class="card">
    <h2>Identitas &amp; Gejala Pasien</h2>
    <div class="grid">
      <div><strong>Nama Lengkap:</strong> ${safeName}</div>
      <div><strong>NIK:</strong> ${safeNik}</div>
      <div><strong>Domisili:</strong> Kec. ${safeKec}, Kab. Madiun</div>
      <div><strong>Gejala:</strong> ${[batuk ? "Batuk ≥ 2 minggu" : "", demam ? "Demam/keringat malam" : "", bbTurun ? "BB turun" : ""].filter(Boolean).join(", ") || "Tidak ada gejala utama"}</div>
    </div>
  </div>

  <div class="card">
    <h2>Hasil Skrining Awal Foto Toraks</h2>
    <p><span class="badge">${safeResult}</span> &nbsp; <strong>Skor Keyakinan AI:</strong> ${safeConf}%</p>
    ${findingsList ? `<ul>${findingsList}</ul>` : ""}
    <p style="font-size:13px; margin-top:10px;"><strong>Rekomendasi Awal:</strong> ${safeRec}</p>
  </div>

  ${(safeB64 || safeOverlayB64) ? `
  <div class="card">
    <h2>Perbandingan Foto Paru: Sebelum &amp; Sesudah Analisis AI (Heatmap)</h2>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:8px;">
      ${safeB64 ? `
      <div style="text-align:center;">
        <div style="position:relative; height:240px; background:#09090b; border-radius:8px; border:1px solid #d4d4d8; overflow:hidden;">
          <img src="data:${safeMime};base64,${safeB64}" alt="Foto Rontgen Sebelum Analisis" style="width:100%; height:100%; object-fit:contain;" />
        </div>
        <div style="font-size:11px; color:#52525b; margin-top:5px;"><strong>1. Sebelum Analisis</strong> — Foto Rontgen Asli</div>
      </div>` : ""}
      ${safeOverlayB64 ? `
      <div style="text-align:center;">
        <div style="position:relative; height:240px; background:#09090b; border-radius:8px; border:1px solid #d4d4d8; overflow:hidden;">
          ${safeB64 ? `<img src="data:${safeMime};base64,${safeB64}" alt="Foto Rontgen Dasar" style="width:100%; height:100%; object-fit:contain;" />` : ""}
          <img src="data:image/png;base64,${safeOverlayB64}" alt="Overlay Heatmap AI" style="position:absolute; inset:0; width:100%; height:100%; object-fit:contain; opacity:0.82;" />
        </div>
        <div style="font-size:11px; color:#52525b; margin-top:5px;"><strong>2. Sesudah Analisis</strong> — Foto + Warna Heatmap AI${typeof result.xray_detail_json?.cnn_tb_score === "number" ? ` (${Number(result.xray_detail_json.cnn_tb_score)}%)` : ""}</div>
      </div>` : ""}
    </div>
    <p style="font-size:11.5px; color:#3f3f46; margin-top:10px; line-height:1.55;">
      <strong>Arti Warna di Foto Anda:</strong> Bagian berwarna <strong>merah/kuning</strong> menandai area foto paru yang paling diperhatikan AI karena tampak lebih berkabut atau lebih putih dibanding paru sehat (hijau). Ini <strong>bukan vonis sakit TBC</strong> — hanya petunjuk awal agar dokter bisa memeriksa lebih cepat. Kepastian tetap lewat <strong>tes dahak gratis (TCM GeneXpert)</strong> di Puskesmas.
    </p>
  </div>` : ""}

  ${isPositiveOrSuspect ? `
  <div class="alert">
    <strong>Tindak Lanjut Segera — Hubungi Tenaga Kesehatan &amp; Puskesmas Terdekat:</strong>
    <ul>
      <li>Bawa hasil cetak PDF ini beserta e-KTP ke <strong>Puskesmas Kec. ${result.kecamatan}</strong> atau <strong>Puskesmas Jiwan Kab. Madiun</strong> untuk pemeriksaan dahak <strong>TCM (GeneXpert)</strong> gratis.</li>
      <li>Gunakan masker medis, jaga ventilasi ruangan, dan hindari kontak erat dengan anak/lansia sebelum konfirmasi dokter.</li>
      <li>Layanan Darurat / Informasi Cepat: <strong>PSC 119 Kab. Madiun</strong> atau loket Poli Paru / DOTS Puskesmas setempat.</li>
    </ul>
  </div>` : ""}

  <div class="disclaimer">
    <strong>Disclaimer Medis Resmi:</strong>
    <ul>
      <li>Hasil analisis AI ini merupakan <strong>alat bantu skrining awal</strong>, bukan diagnosis medis final.</li>
      <li>Kepastian diagnosis Tuberkulosis (TBC) dan pemberian Obat Anti Tuberkulosis (OAT) hanya ditetapkan oleh Dokter setelah pemeriksaan fisik dan tes dahak TCM (GeneXpert) di Puskesmas/RS.</li>
      <li>Dokumen ini bersifat rahasia medis pribadi dan terhubung ke sistem surveilans Dinas Kesehatan Kab. Madiun.</li>
    </ul>
  </div>
  <script>window.onload = function() { setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

    const win = window.open("", "_blank", "width=840,height=900");
    if (win) {
      win.opener = null;
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
  };

  return (
    <section id="cek-tbc" className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
            Cek Mandiri Masyarakat (Gratis)
          </p>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5 flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-[#e03153] dark:text-[#e03153]" />
            Cek Mandiri TBC &amp; Scan Foto Toraks
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
            Pasien dapat melakukan skrining gejala TBC dan mengunggah foto rontgen toraks secara mandiri. Hasil langsung diteruskan ke panel <strong>Petugas Kesehatan &amp; Admin Dinas Kesehatan</strong> untuk ditindaklanjuti.
          </p>
        </div>

        <div className="flex items-center gap-3 p-3 rounded-2xl liquid-glass border border-[#b8bcb3]/80 dark:border-white/15 shrink-0 max-w-sm">
          <PeelSticker
            src="/nusa-char-nakes-v2.jpg"
            alt="Asisten AI Radiologi NUSA Sehati"
            className="w-18 h-16 shrink-0"
            backLabel="AI TBC"
          />
          <div className="text-[11px] leading-snug">
            <p className="font-bold text-slate-900 dark:text-white">Asisten Skrining TBC</p>
            <p className="text-slate-600 dark:text-slate-300">
              Unggah foto rontgen dada untuk pembacaan awal kondisi paru &amp; penanda area fokus.
            </p>
          </div>
        </div>
      </div>

      <TbcWorkflowDisclaimer />

      {/* Progress Kerja Persentase (%) */}
      <div className="p-4 rounded-2xl backdrop-blur-xl bg-white/75 dark:bg-zinc-900/75 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)] space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#171717] dark:text-white">{workProgressLabel}</span>
          <span className="font-mono font-extrabold text-[#e03153] tabular-nums">{workProgressPct}%</span>
        </div>
        <div className="w-full h-2 rounded-full bg-[#e7e9eb] dark:bg-zinc-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#171717] via-[#e03153] to-[#e03153] transition-all duration-500"
            style={{ width: `${workProgressPct}%` }}
          />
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#e7e9eb] hover:bg-[#d8dce0] text-[#171717] font-bold text-xs transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Foto Toraks</span>
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </div>

          <div
            onClick={() => !previewUrl && fileRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onDragEnter={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDragging(false);
            }}
            onDrop={handleDrop}
            className={`relative h-56 rounded-xl bg-slate-950 border-2 border-dashed flex flex-col items-center justify-center overflow-hidden p-3 text-center transition-colors ${
              isDragging
                ? "border-[#e03153] bg-[#e03153]/10"
                : "border-[#e03153]/50"
            } ${!previewUrl ? "cursor-pointer" : ""}`}
          >
            {previewUrl ? (
              <div
                onClick={() => setZoomOpen(true)}
                className="relative h-full flex items-center justify-center cursor-zoom-in group"
                title="Klik untuk Preview & Zoom X-Ray"
              >
                <img src={previewUrl} alt="Foto Toraks Pasien" className="max-h-full object-contain rounded" />
                {result && showXrayHeatmap && (
                  <XrayHeatmapOverlay toraksResult={result.toraks_result} xrayDetail={result.xray_detail_json} />
                )}
              </div>
            ) : (
              <>
                <ShaderAnimation className="opacity-85 pointer-events-none" />
                <div className="relative z-10 space-y-1.5 text-slate-200 px-3 py-2 rounded-xl bg-black/35 backdrop-blur-sm border border-white/10">
                  <Scan className="w-8 h-8 text-[#e03153] mx-auto" />
                  <p className="text-xs font-semibold text-white">
                    {isDragging ? "Lepaskan Foto Rontgen di Sini" : "Klik atau Seret Foto Rontgen Toraks"}
                  </p>
                  <p className="text-[10px] text-slate-300">
                    JPG/PNG maks 5 MB • Skrining Awal Foto Rontgen Dada (PA/AP)
                  </p>
                </div>
              </>
            )}

            {previewUrl && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="absolute top-2 left-2 z-10 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-900/85 hover:bg-slate-800 text-white border border-white/20 flex items-center gap-1"
              >
                <ZoomIn className="w-3 h-3" />
                <span>Zoom</span>
              </button>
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
                    <span>Peta Fokus Area Paru</span>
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
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Kecamatan Domisili*</label>
              <CustomSelect
                value={kecamatan}
                onChange={(val) => setKecamatan(val)}
                options={KECAMATAN_MADIUN.map((k) => ({ value: k, label: `Kec. ${k}` }))}
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#e7e9eb]/70 dark:bg-zinc-900/30 border border-slate-200 dark:border-slate-700 space-y-1.5">
            <p className="font-bold text-[#171717] dark:text-green-200">Apakah Anda mengalami gejala berikut?</p>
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

          {/* Menu Prompting Panduan Medis (RAG TBC) */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white/75 dark:bg-zinc-900/60 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowPromptMenu((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-zinc-800/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Bot className="w-4 h-4 text-[#e03153] shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold text-[#171717] dark:text-white text-[11px]">
                    Panduan Pertanyaan &amp; Fokus Medis (Prompting)
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                    Fokus aktif: {CLINICAL_PROMPT_PRESETS.find((p) => p.id === promptPreset)?.label}
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  showPromptMenu ? "rotate-180" : ""
                }`}
              />
            </button>
            {showPromptMenu && (
              <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 space-y-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Pilih Arah Jawaban Medis
                  </label>
                  <CustomSelect
                    value={promptPreset}
                    onChange={(val) => setPromptPreset(val)}
                    options={CLINICAL_PROMPT_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Catatan / Pertanyaan Medis Khusus (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={400}
                    placeholder="Contoh: Riwayat kontak serumah dengan pasien TBC, atau fokus penjelasan efek gejala pada lansia..."
                    value={customClinicalPrompt}
                    onChange={(e) => setCustomClinicalPrompt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-[11px] resize-none focus:outline-none focus:ring-2 focus:ring-[#e03153]"
                  />
                  <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1">
                    Instruksi ini membantu mengarahkan ringkasan hasil pemeriksaan TBC agar lebih sesuai kebutuhan medis.
                  </p>
                </div>
              </div>
            )}
          </div>

          <AiQuotaStrip aiUsage={aiUsage} cooldownSec={cooldownSec} />

          <button
            type="submit"
            disabled={isAnalyzing || cooldownSec > 0}
            className="w-full py-3 rounded-xl bg-[#e03153] hover:bg-[#c82646] disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold flex items-center justify-center gap-2 shadow-md transition-colors"
          >
            {isAnalyzing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-white/90" />
                <span>Menganalisis Foto Toraks &amp; Gejala...</span>
              </>
            ) : cooldownSec > 0 ? (
              <>
                <RefreshCw className="w-4 h-4 text-white/90" />
                <span>Jeda Antrean AI ({cooldownSec} detik)...</span>
              </>
            ) : (
              <>
                <Scan className="w-4 h-4 text-white/90" />
                <span>CEK HASIL TBC SEKARANG</span>
              </>
            )}
          </button>
        </form>

        {/* Hasil Cek Mandiri */}
        <div className="lg:col-span-6 p-6 rounded-2xl liquid-glass flex flex-col justify-between space-y-4 lg:max-h-[700px] lg:overflow-y-auto pr-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-200/70 dark:border-slate-700/60 pb-3 mb-4">
              Hasil Skrining Mandiri &amp; Rekomendasi Medis
            </h3>

            {result ? (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-xl border-l-4 ${
                    result.toraks_result.toLowerCase().includes("bukan foto rontgen")
                      ? "bg-rose-50 border-rose-600 dark:bg-rose-950/40"
                      : result.toraks_result === "Normal"
                        ? "bg-[#e7e9eb]/60 border-green-600 dark:bg-zinc-900/40"
                        : "bg-yellow-50 border-yellow-500 dark:bg-yellow-950/30"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-600 dark:text-slate-300">Status Skrining</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#e03153] text-white/90 font-mono font-bold text-[11px]">
                      AI Confidence: {result.ai_confidence}%
                    </span>
                  </div>
                  <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">{result.toraks_result}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Pasien: <strong>{result.patient_name}</strong> • Kec. {result.kecamatan}
                  </p>
                </div>

                <XrayStructuredReport
                  findings={result.findings_json || result.ai_findings || []}
                  xrayDetail={result.xray_detail_json}
                  compact={false}
                  plainLanguage
                />

                <div className="p-3.5 rounded-xl bg-[#e7e9eb]/60 dark:bg-zinc-900/40 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#171717] dark:text-white/90">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Langkah Tindak Lanjut</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{result.recommendation}</p>
                </div>

                <div className="p-4 rounded-xl bg-[#f5f6f7]/90 dark:bg-zinc-900/70 border border-[#e7e9eb] dark:border-zinc-800 text-xs space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#e7e9eb] dark:border-zinc-800">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#171717] dark:text-white">
                      <Bot className="w-4 h-4 text-[#e03153]" />
                      <span>Ringkasan &amp; Panduan Medis Terarah</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => runClinicalAi(result, "gemini")}
                        className="px-2.5 py-1 rounded-lg bg-[#171717] hover:bg-[#2a2c30] text-white text-[10px] font-bold disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {aiLoading ? "Memproses..." : "Terapkan Fokus Medis"}
                      </button>
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => runClinicalAi(result, "medgemma")}
                        className="px-2.5 py-1 rounded-lg bg-[#e03153] hover:bg-[#c82646] text-white text-[10px] font-bold disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {aiLoading ? "Memproses..." : "Opini Klinis Kedua"}
                      </button>
                    </div>
                  </div>
                  {aiLoading ? (
                    <p className="text-[#7a868c] dark:text-zinc-400 italic">Menyusun analisis klinis AI...</p>
                  ) : (
                    <FormattedClinicalNote text={aiNote || result.recommendation} />
                  )}
                </div>

                {result.toraks_result.toLowerCase().includes("bukan foto rontgen") ? (
                  <div className="p-3 rounded-xl bg-rose-100/80 dark:bg-rose-900/40 border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-100 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Foto ditolak: bukan foto rontgen paru-paru. Unggah foto X-Ray toraks yang valid untuk mengirim ke antrean.</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {!result.toraks_result.toLowerCase().includes("normal") && (
                      <div className="p-4 rounded-2xl bg-rose-50/90 dark:bg-rose-950/35 border border-[#e03153]/35 text-xs space-y-2">
                        <div className="flex items-center gap-2 font-bold text-[#171717] dark:text-white">
                          <PhoneCall className="w-4 h-4 text-[#e03153] shrink-0" />
                          <span>Terdeteksi Indikasi / Suspek TBC — Segera Hubungi Nakes &amp; Puskesmas Terdekat</span>
                        </div>
                        <p className="text-[11px] text-[#4a5258] dark:text-zinc-300 leading-relaxed">
                          Bawa hasil PDF ini dan e-KTP ke <strong>Puskesmas Kec. {result.kecamatan}</strong> atau{" "}
                          <strong>Puskesmas Jiwan Kab. Madiun</strong> untuk pemeriksaan dahak <strong>TCM (GeneXpert)</strong> gratis.
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <a
                            href="tel:119"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#e03153] hover:bg-[#c82646] text-white text-[11px] font-bold transition-colors"
                          >
                            <PhoneCall className="w-3 h-3" />
                            <span>PSC 119 / Darurat Medis</span>
                          </a>
                          <a
                            href={`https://www.google.com/maps/search/Puskesmas+${encodeURIComponent(result.kecamatan)}+Madiun`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-zinc-900 border border-[#b8bcb3] dark:border-zinc-700 text-[#171717] dark:text-white text-[11px] font-bold hover:border-[#e03153] transition-colors"
                          >
                            <MapPin className="w-3 h-3 text-[#e03153]" />
                            <span>Cari Puskesmas {result.kecamatan}</span>
                          </a>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={handleDownloadPdf}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#171717] hover:bg-[#2a2c30] text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4 text-[#e03153]" />
                        <span>Unduh Hasil Cek Mandiri (PDF)</span>
                      </button>

                      {savedNotice ? (
                        <div className="p-2.5 rounded-xl bg-emerald-100/80 dark:bg-emerald-900/40 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-100 text-[11px] font-semibold flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span className="truncate">{savedNotice}</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSaveToQueue}
                          disabled={isSaving}
                          className="w-full py-2.5 px-4 rounded-xl bg-[#e03153] hover:bg-[#c82646] disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{isSaving ? "Mengirim..." : "Kirim ke Antrean Puskesmas"}</span>
                        </button>
                      )}
                    </div>
                  </div>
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

      {/* Note Box: Cara Kerja Algoritma Hybrid AI, Hasil Benchmark Real, Riset & Referensi Ilmiah */}
      <div className="p-6 rounded-3xl backdrop-blur-md bg-white/85 dark:bg-zinc-900/80 border border-white/80 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_18px_42px_-16px_rgba(23,23,23,0.14)] space-y-4">
        <button
          type="button"
          onClick={() => setShowMethodology((prev) => !prev)}
          className="w-full flex items-center justify-between text-left"
        >
          <div className="space-y-0.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
              Metodologi, Benchmark &amp; Referensi Ilmiah
            </p>
            <span className="text-sm font-bold text-[#171717] dark:text-white flex items-center gap-2">
              <Info className="w-4 h-4 text-[#e03153]" />
              Cara Kerja Skrining Foto Toraks, Hasil Evaluasi Awal (89,5% Akurasi) &amp; Referensi Medis
            </span>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[#7a868c] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              showMethodology ? "rotate-180" : ""
            }`}
          />
        </button>

        <div
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            showMethodology ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden min-h-0">
            <div className="space-y-4 pt-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-[#4a5258] dark:text-zinc-300 leading-relaxed">
              <div className="p-4 rounded-2xl bg-white/75 dark:bg-zinc-900/60 border border-[#b8bcb3]/60 dark:border-zinc-800 space-y-2">
                <p className="text-xs font-bold text-[#171717] dark:text-white">
                  1. Cara Kerja Skrining Foto Toraks
                </p>
                <ul className="space-y-1.5 list-disc pl-4">
                  <li>
                    <strong>Pemeriksaan Keaslian Foto:</strong> Memastikan gambar yang diunggah benar-benar foto
                    rontgen dada (PA/AP) dan menolak foto non-rontgen (0% lolos).
                  </li>
                  <li>
                    <strong>Penandaan Area Fokus Paru:</strong> Menghitung skor indikasi area paru serta menandai
                    lokasi fokus yang perlu diperhatikan secara konsisten (100% identik pada uji ulang 20x).
                  </li>
                  <li>
                    <strong>Evaluasi 7 Tanda Klinis:</strong> Merangkum 7 parameter paru (infiltrat, kavitas, efusi,
                    konsolidasi, dll.) dan meneruskan ke antrean verifikasi Dokter Spesialis Paru (Sp.P).
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-2xl bg-white/75 dark:bg-zinc-900/60 border border-[#b8bcb3]/60 dark:border-zinc-800 space-y-2">
                <p className="text-xs font-bold text-[#171717] dark:text-white">
                  2. Pengukuran Riset &amp; Hasil Evaluasi Awal
                </p>
                <ul className="space-y-1.5 list-disc pl-4">
                  <li>
                    <strong>Sampel Uji Standar:</strong> Diuji langsung pada sampel klinis publik (<em>n = 19</em>{" "}
                    foto PA/AP: 9 Tuberculosis + 10 Normal, rata-rata 6,42 detik/foto).
                  </li>
                  <li>
                    <strong>Hasil Sistem Terpadu (Aktif):</strong> Akurasi <strong>89,5%</strong>, Sensitivitas{" "}
                    <strong>88,9%</strong>, Spesifisitas <strong>90,0%</strong>, F1-Score <strong>88,9%</strong> (
                    <code>TP=8, TN=9, FP=1, FN=1</code>), lebih tajam dibanding pembacaan visual tunggal (Akurasi
                    73,7%, Spesifisitas 60,0%).
                  </li>
                  <li>
                    <strong>Evaluasi Klinis:</strong> Menggunakan <em>Confusion Matrix</em> mengacu ambang skrining
                    TBC WHO (Sensitivitas ≥ 90%, Spesifisitas ≥ 70%), uji konsistensi 20x, dan kesepakatan Dokter Paru.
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
                  2017 — lokalisasi lesi paru yang dapat diaudit klinis.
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

            <div className="p-4 rounded-2xl bg-[#e03153]/[0.06] dark:bg-[#e03153]/[0.10] border border-[#e03153]/25 space-y-2.5 text-[11px] text-[#3f464b] dark:text-zinc-200 leading-relaxed">
              <p className="text-xs font-bold text-[#171717] dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#e03153] shrink-0" />
                <span>4. Patokan Penilaian Awal — Kenapa Tidak Perlu Panik Jika Terdeteksi</span>
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <ul className="space-y-1.5 list-disc pl-4">
                  <li>
                    <strong>Patokan 7 Tanda Radiologi Paru:</strong> Sistem memeriksa secara terstruktur{" "}
                    <em>lokasi lesi, infiltrat (bercak), kavitas (rongga), konsolidasi, efusi pleura, fibrosis/kalsifikasi
                    (bekas infeksi lama),</em> dan <em>pola milier</em>.
                  </li>
                  <li>
                    <strong>Digabung Gejala Klinis:</strong> Pembacaan foto rontgen dipadukan dengan gejala yang Anda
                    centang (batuk ≥ 2 minggu, demam/keringat malam, berat badan turun) agar penilaiannya lebih terarah.
                  </li>
                </ul>
                <ul className="space-y-1.5 list-disc pl-4">
                  <li>
                    <strong>Akurat tapi Bukan Sempurna (Bisa Positif Palsu):</strong> Pada uji awal{" "}
                    <code>n = 19</code>, akurasi tercatat <strong>89,5%</strong> (masih ada peluang keliru, mis. akibat{" "}
                    <em>pneumonia, bronkitis, bekas luka paru lama,</em> atau pencahayaan foto rontgen kurang ideal).
                  </li>
                  <li>
                    <strong>Jangan Panik — TBC Bisa Sembuh Tuntas:</strong> Status{" "}
                    <em>Indikasi / Suspek TBC</em> <strong>bukan vonis medis final</strong>. Konfirmasi resmi tetap
                    memakai <strong>tes dahak TCM (GeneXpert) gratis</strong> dan pemeriksaan{" "}
                    <strong>Dokter Spesialis Paru (Sp.P)</strong>. Pengobatan OAT pemerintah tersedia gratis &amp; bisa
                    sembuh total bila ditangani sejak dini.
                  </li>
                </ul>
              </div>
            </div>
          </div>
          </div>
        </div>
      </div>

      <XrayZoomModal
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        imageUrl={previewUrl}
        patientName={result?.patient_name || patientName}
        toraksResult={result?.toraks_result}
        xrayDetail={result?.xray_detail_json}
        showHeatmap={showXrayHeatmap}
        onToggleHeatmap={() => setShowXrayHeatmap((v) => !v)}
      />
    </section>
  );
}
