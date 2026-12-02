# NUSA Health AI (National Unified Smart Health Assistant)
> **Platform Asisten Kesehatan Cerdas Terintegrasi Berbasis AI, SATUSEHAT HL7 FHIR, dan Analitik Geospasial (GIS)**

---

## 📌 Ringkasan Eksekutif

**NUSA Health AI** adalah platform kesehatan digital yang dirancang untuk mendukung transformasi layanan kesehatan primer dan program prioritas nasional (Puskesmas, Posyandu, Sekolah, dan Dinas Kesehatan). 

Sistem ini memecahkan 3 masalah utama operasional nakes di lapangan:
1. **Bebas Dobel Input (Single Entry System)**: Terintegrasi langsung dengan **SATUSEHAT Kemenkes RI (HL7 FHIR REST API)** dan didukung fitur **e-KTP OCR Scanner**, sehingga nakes tidak perlu mengetik ulang data pasien atau mencatat dobel di berbagai aplikasi.
2. **Pemetaan Geospasial Interaktif (GIS Heatmap)**: Memvisualisasikan sebaran kasus penyakit (seperti Diabetes Melitus, Hipertensi, Risiko Kanker Paru, Stunting, hingga Status Tatalaksana) sampai ke tingkat Desa/Kelurahan di wilayah kerja Puskesmas (Pilot: Puskesmas Jiwan, Kab. Madiun).
3. **AI Multi-Agent & Decision Support**: Analisis prediktif dini, deteksi faktor risiko abnormal, serta rekomendasi tindak lanjut intervensi nakes/kader secara otomatis.

---

## 🛠️ Tech Stack Arsitektur

```
┌────────────────────────────────────────────────────────────────────────┐
│                        NUSA HEALTH AI ECOSYSTEM                        │
├────────────────────────────────┬───────────────────────────────────────┤
│ Frontend (Next.js 14 AppRouter)│ Backend API (Laravel 11 REST API)     │
│ • TypeScript + Tailwind CSS    │ • PHP 8.2+ / Laravel 11 Framework     │
│ • Shadcn UI / Lucide Icons     │ • PostgreSQL (PostGIS) / MySQL        │
│ • Leaflet.js / MapLibre (GIS)  │ • SATUSEHAT FHIR Client (OAuth 2.0)   │
│ • Client-side KTP OCR Engine   │ • Fast Excel Importer (ASIK Ingestion)│
│ • TanStack Query & Zustand     │ • RESTful JSON API + Sanctum Auth     │
└────────────────────────────────┴───────────────────────────────────────┘
```

---

## 📁 Struktur Direktori Proyek

```
D:\Landing Page\NUSA KESEHATAN\
├── Data CKG SEKOLAH/             # Arsip data agregat CKG Anak Sekolah (ASIK)
├── Data CKG UMUM/                # Arsip data agregat CKG Umum BBL, Balita, Dewasa, Lansia
├── IMUNISASI/                    # Arsip data cakupan imunisasi Puskesmas & Kab/Kota
├── TATA LAKASANA/                # Arsip data dan dashboard 4 Prioritas Tatalaksana
│
├── docs/                         # Spesifikasi & Dokumentasi Desain Sistem
│   ├── ARCHITECTURE.md           # Desain Arsitektur Sistem & Data Flow
│   ├── DATABASE_SCHEMA.md        # Rancangan Skema Basis Data & ERD
│   ├── SATUSEHAT_INTEGRATION.md  # Spesifikasi Integrasi API HL7 FHIR Kemenkes
│   ├── KTP_OCR_WORKFLOW.md       # Alur Kerja Pemindaian KTP & Anti-Double Input
│   └── GIS_MAPPING_SPEC.md       # Spesifikasi Peta Spasial & Polygon Desa Jiwan
│
├── nusa-frontend/                # Proyek Next.js (Akan diinisialisasi)
│   ├── src/
│   │   ├── app/                  # App Router Next.js (Dashboard, GIS, Pasien, OCR)
│   │   ├── components/           # UI Components, MapViewer, KtpScanner, Charts
│   │   ├── lib/                  # API Client, GeoJSON loader, OCR utilities
│   │   └── types/                # TypeScript Interfaces (FHIR, Patient, MapData)
│   └── package.json
│
└── nusa-backend/                 # Proyek Laravel 11 (Akan diinisialisasi)
    ├── app/
    │   ├── Http/Controllers/     # API Controllers (Patient, GIS, SatuSehat, Screenings)
    │   ├── Services/             # SatuSehatService, OcrMatchingService, GisService
    │   ├── Models/               # Eloquent Models (Patient, Village, Screening, etc.)
    │   └── Imports/              # Maatwebsite Excel Importers (ASIK Parser)
    ├── database/migrations/      # Skema tabel relasional & geospasial
    └── routes/api.php            # Endpoint API untuk Next.js
```

---

## 🚀 Rencana Rilis & Milestone

* **Fase 1 (Data Ingestion & GIS Dashboard)**: Impor data Excel mentah ASIK yang sudah diamankan ke database lokal Laravel, lalu tampilkan peta sebaran penyakit (Diabetes, Hipertensi, Risiko Kanker Paru) di Next.js dengan poligon 14 desa Kecamatan Jiwan.
* **Fase 2 (e-KTP OCR & Auto-Fill)**: Integrasi modul pembacaan identitas KTP via kamera/upload di Next.js, pencocokan otomatis dengan antrean pasien, dan penyimpanan instan ke backend.
* **Fase 3 (SATUSEHAT Live Bridge)**: Koneksi *real-time* ke server Kemenkes (OAuth 2.0 + HL7 FHIR) menggunakan identitas faskes Puskesmas Jiwan (`IHS: 1000122846`).
