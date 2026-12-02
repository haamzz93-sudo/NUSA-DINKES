# Alur Kerja Pemindaian KTP OCR & Anti-Double Input

Dokumen ini menjelaskan alur teknis modul **e-KTP OCR (Optical Character Recognition)** dan algoritma pencocokan otomatis (*Auto-Matching*) pada NUSA Health AI.

---

## 1. Masalah yang Diselesaikan

Berdasarkan data riil Puskesmas Jiwan:
* Terdapat **9.021 antrean tatalaksana** hasil skrining massal yang kolom NIK-nya berstatus **`Belum diketahui`** (karena nakes lapangan tidak sempat mencatat NIK 16 digit saat skrining cepat di posyandu).
* Ketika warga datang ke Puskesmas, nakes harus mencari nama satu per satu, menanyakan NIK, mengetik ulang alamat, dan menginput form dari awal. Hal ini menyebabkan waktu antrean panjang dan risiko input dobel.

---

## 2. Alur Kerja Solusi NUSA

```mermaid
sequenceDiagram
    autonumber
    actor Nakes
    participant NextJS as NUSA Frontend (Next.js)
    participant OCR as Client/Edge OCR Engine
    participant Laravel as NUSA Backend (Laravel)
    participant LocalDB as Database NUSA
    participant SatuSehat as SATUSEHAT API

    Nakes->>NextJS: Arahkan Kamera ke e-KTP Warga
    NextJS->>OCR: Tangkap Frame & Crop Kartu KTP
    OCR-->>NextJS: Ekstrak Teks (NIK, Nama, Tgl Lahir, Desa, RT/RW)
    NextJS->>Laravel: POST /api/v1/patients/scan-match (Hasil OCR)
    
    rect rgb(240, 248, 255)
        note over Laravel, LocalDB: Tahap 1: Fuzzy Matching Antrean Lokal
        Laravel->>LocalDB: Cari Nama & Tgl Lahir di Antrean Tatalaksana
        alt Ditemukan Kecocokan (Confidence > 85%)
            LocalDB-->>Laravel: Match! (Update NIK kosong menjadi NIK resmi KTP)
        else Pasien Belum Pernah Skrining
            LocalDB-->>Laravel: Pasien Baru (Siapkan Profil Baru)
        end
    end

    rect rgb(245, 255, 245)
        note over Laravel, SatuSehat: Tahap 2: Tarik Riwayat SATUSEHAT
        Laravel->>SatuSehat: GET /Patient & /Observation by NIK
        SatuSehat-->>Laravel: Riwayat Medis / Penyakit Sebelumnya
    end

    Laravel-->>NextJS: Payload Lengkap (Biodata + Riwayat Skrining)
    NextJS-->>Nakes: Formulir Pemeriksaan TERISI OTOMATIS (100%)
    Nakes->>NextJS: Input Tensi & Gula Darah Hari Ini -> Klik [SIMPAN]
    NextJS->>Laravel: Simpan Rekam Medis (Otomatis Sync ke SATUSEHAT)
```

---

## 3. Komponen OCR yang Digunakan

1. **Preprocessing Citra (Frontend)**:
   * Menggunakan Canvas API HTML5 untuk normalisasi kontras, *grayscale*, dan *binarization* otomatis agar teks KTP yang pudar tetap terbaca jelas.
   * *Bounding Box Detector* untuk memotong area NIK dan Biodata.
2. **Mesin Ekstraksi Teks**:
   * Opsi Ringan: **Tesseract.js** (berjalan langsung di peramban/browser nakes tanpa membebani server).
   * Opsi AI Cerdas (Hybrid): Mengirim citra ke endpoint backend `POST /api/v1/ocr/process` yang didukung model Vision AI ringan untuk mengoreksi angka NIK yang mirip huruf (misal: angka `0` terbaca huruf `O`, atau angka `1` terbaca huruf `I` / `l`).

---

## 4. Algoritma Pencocokan Otomatis (*Fuzzy Matching*)

Untuk menyambungkan KTP dengan 9.021 data ASIK yang tanpa NIK:

* **Formula Skor Kemiripan**:
  $$\text{Score} = (0.50 \times \text{Levenshtein}(\text{Nama KTP}, \text{Nama ASIK})) + (0.35 \times \text{Match}(\text{Tgl Lahir})) + (0.15 \times \text{Match}(\text{Desa}))$$
* **Ambang Batas Keputusan**:
  * $\ge 85\%$: **Auto-Link**. Sistem langsung menggabungkan riwayat skrining lama dengan NIK baru secara otomatis.
  * $70\% - 84\%$: **Tampilkan Konfirmasi 1-Klik**. Sistem menampilkan pesan: *"Apakah pasien ini sama dengan Sdr. IVAN PANDU RAHARJO yang diperiksa tgl 21 Sep 2026?"* dengan tombol Ya/Tidak.
  * $< 70\%$: Sistem mendaftarkan sebagai data kunjungan baru.

Dengan metode ini, beban kerja administratif nakes berkurang hingga **80%** dan integritas data SATUSEHAT meningkat drastis.
