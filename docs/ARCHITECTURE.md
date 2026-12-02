# Arsitektur Sistem NUSA Health AI

Dokumen ini mendefinisikan arsitektur menyeluruh sistem **NUSA Health AI**, alur pertukaran data (*data flow*), serta pembagian peran antara frontend **Next.js**, backend **Laravel 11**, **SATUSEHAT Kemenkes**, dan **Mesin GIS**.

---

## 1. Diagram Arsitektur Tingkat Tinggi (High-Level Architecture)

```mermaid
graph TD
    User["Tenaga Kesehatan / Petugas Puskesmas"] -->|Akses Web Browser / Tablet| FE["NUSA Frontend (Next.js 14)"]
    
    subgraph Frontend_Layer ["Frontend Layer (Next.js 14 App Router)"]
        FE --> UI_Dashboard["Dashboard Eksekutif & Monev"]
        FE --> UI_GIS["GIS Map View (Leaflet / Heatmap Desa)"]
        FE --> UI_OCR["KTP Scanner Module (Webcam / Upload)"]
        FE --> UI_Patient["Form Skrining & Tatalaksana Pasien"]
    end

    FE -->|REST API JSON / Bearer Token| BE["NUSA Backend (Laravel 11 REST API)"]

    subgraph Backend_Layer ["Backend Layer (Laravel 11 API Gateway)"]
        BE --> Auth_Module["Sanctum Auth & RBAC (Nakes / Admin / Dinkes)"]
        BE --> Patient_Service["Patient & Screening Service"]
        BE --> GIS_Service["GIS & GeoJSON Aggregator"]
        BE --> OCR_Matcher["Fuzzy Matching Engine (KTP vs Antrean ASIK)"]
        BE --> SatuSehat_Service["SATUSEHAT FHIR Client (OAuth 2.0)"]
        BE --> Excel_Importer["Batch Excel Importer (ASIK Raw Ingestion)"]
    end

    subgraph Data_Storage ["Penyimpanan Data"]
        BE --> DB[("Database Relasional & Spasial (PostgreSQL / MySQL)")]
        Excel_Files["Data Mentah ASIK (Folder CKG & Tatalaksana)"] -->|Artisan Command / Upload| Excel_Importer
    end

    subgraph External_Gov ["Ekosistem Kemenkes RI"]
        SatuSehat_Service <-->|REST API HL7 FHIR (OAuth2)| SS_Server["SATUSEHAT Platform Server"]
        SS_Server --> IHS_Org["Puskesmas Jiwan (IHS: 1000122846)"]
    end
```

---

## 2. Alur Data Utama (Primary Data Flows)

### Flow 1: Pendaftaran Pasien Baru / Pemeriksaan via KTP OCR (Bebas Input Ganda)
1. Pasien datang ke Puskesmas Jiwan / Posyandu.
2. Petugas mengarahkan kamera webcam/HP ke e-KTP pasien di halaman NUSA Frontend.
3. KTP OCR mengekstrak: NIK, Nama, Tanggal Lahir, Jenis Kelamin, Alamat (RT/RW/Desa/Kecamatan).
4. Frontend mengirim data teks hasil OCR ke Laravel Backend: `POST /api/v1/patients/scan-lookup`.
5. Backend melakukan 2 hal secara paralel:
   - **Local Check & Fuzzy Match**: Mencocokkan dengan antrean 9.021 pasien ASIK yang berstatus *NIK Belum diketahui*. Jika cocok (Nama + Tgl Lahir mirip), data langsung di-*link*.
   - **SATUSEHAT Query**: Menembak `GET /fhir-r4/v1/Patient?identifier=https://fhir.kemkes.go.id/id/nik|{NIK}` untuk mengambil riwayat medis nasional.
6. Frontend menampilkan form yang sudah **100% terisi otomatis** (*auto-filled*).
7. Petugas hanya melengkapi hasil pemeriksaan fisik (tensi, gula darah, dll.) lalu klik **Simpan Sekali**.
8. Backend menyimpan ke database internal dan langsung mengirimkan event sync ke SATUSEHAT Kemenkes.

---

### Flow 2: Pemetaan Spasial GIS (Kasus Diabetes, Hipertensi, Kanker Paru)
1. Data kasus per desa didapatkan dari:
   - Data agregat hasil impor Excel ASIK Kemenkes (Januari–November 2026).
   - Data skrining harian baru yang tersimpan dari modul NUSA.
2. User membuka menu **GIS Pemetaan** di Next.js.
3. Frontend meminta data metrik: `GET /api/v1/gis/map-data?disease=diabetes&year=2026`.
4. Laravel menghitung statistik per desa di Kecamatan Jiwan (14 Desa: Jiwan, Bukur, Sambirejo, Sukolilo, Kincang Wetan, dll.) dan menggabungkannya dengan file poligon `jiwan_villages.geojson`.
5. Frontend me-render peta tematik dengan gradasi warna (*Choropleth*):
   - **Merah Tua**: Desa dengan prevalensi tinggi / tatalaksana rendah.
   - **Kuning**: Sedang.
   - **Hijau**: Terkendali / capaian skrining tuntas.
6. Klik pada desa memunculkan *popup insight* detail kasus (misal: "Desa Sambirejo: 10 Kasus Baru DM, 8 Riwayat DM, Perlu Intervensi").

---

## 3. Komponen & Tanggung Jawab Teknologi

| Layer | Teknologi | Peran Utama |
| :--- | :--- | :--- |
| **Frontend** | Next.js 14 (App Router, TypeScript) | Antarmuka interaktif nakes, Leaflet.js untuk peta GIS, integrasi kamera KTP OCR, visualisasi grafik Recharts/Chart.js. |
| **Styling** | Tailwind CSS + Shadcn UI | Desain UI modern, responsif, dan ringan untuk laptop maupun tablet nakes di posyandu. |
| **Backend API** | Laravel 11 (PHP 8.2+) | API Gateway, autentikasi nakes, parser Excel ASIK, manajemen antrean tatalaksana, klien FHIR SATUSEHAT. |
| **Database** | PostgreSQL + PostGIS (atau MySQL 8+) | Penyimpanan data pasien, riwayat skrining, hasil tatalaksana, dan geometri spasial wilayah desa. |
| **External API**| SATUSEHAT HL7 FHIR (Kemenkes) | Sumber data nasional dan tujuan sinkronisasi kepatuhan program Kemenkes. |
