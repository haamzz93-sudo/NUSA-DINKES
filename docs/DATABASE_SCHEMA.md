# Skema Basis Data NUSA Health AI

Dokumen ini menjelaskan struktur tabel relasional dan geospasial pada basis data NUSA Health AI di Laravel 11. Skema dirancang agar mampu menampung:
1. **Data Agregat Historis ASIK Kemenkes** (Desa/Kelurahan per penyakit prioritas).
2. **Data Individu Pasien (Master Patient Index)** hasil pemindaian KTP OCR & integrasi SATUSEHAT.
3. **Data Poligon Wilayah (GIS Geospasial)** untuk pemetaan interaktif.

---

## 1. Diagram Relasi Entitas (ERD)

```mermaid
erDiagram
    VILLAGES ||--o{ AGGREGATE_DISEASE_STATS : "memiliki"
    VILLAGES ||--o{ PATIENTS : "domisili"
    PATIENTS ||--o{ SCREENING_RECORDS : "memiliki"
    PATIENTS ||--o{ TATALAKSANA_RECORDS : "memiliki"
    PATIENTS ||--o{ SATUSEHAT_SYNC_LOGS : "sinkronisasi"
    USERS ||--o{ SCREENING_RECORDS : "mencatat"

    VILLAGES {
        bigint id PK
        string code "Kode Kemendagri / BPS"
        string name "Nama Desa/Kelurahan"
        string district "Kecamatan (Jiwan)"
        string regency "Kabupaten (Madiun)"
        string province "Provinsi (Jawa Timur)"
        json geojson_boundary "Poligon batas desa"
        decimal latitude
        decimal longitude
    }

    AGGREGATE_DISEASE_STATS {
        bigint id PK
        bigint village_id FK
        string category "dewasa / lansia / usekrem / balita"
        int year "2026"
        string month "Januari-November"
        int total_screened "Total diskrining"
        int diabetes_cases "Kasus DM Akhir"
        int diabetes_history "Riwayat DM"
        int hypertension_cases "Kasus Hipertensi"
        int lung_cancer_risk "Risiko Kanker Paru"
        int ckd_risk "Ginjal Kronis"
        int anemia_cases "Kasus Anemia"
        int stunting_cases "Kasus Gizi Buruk"
    }

    PATIENTS {
        bigint id PK
        string nik UK "16 Digit NIK"
        string ihs_id "SATUSEHAT Patient ID"
        string full_name "Nama Pasien"
        date birth_date "Tanggal Lahir"
        string gender "L / P"
        string blood_type
        string phone_number
        bigint village_id FK
        string address_detail "RT/RW / Nama Jalan"
        decimal latitude "Koordinat rumah (opsional)"
        decimal longitude "Koordinat rumah (opsional)"
        string ocr_raw_text "Metadata pembacaan KTP"
    }

    SCREENING_RECORDS {
        bigint id PK
        bigint patient_id FK
        bigint user_id FK "Nakes pemeriksa"
        datetime check_date "Waktu pemeriksaan"
        decimal systolic "Tensi Sistolik (mmHg)"
        decimal diastolic "Tensi Diastolik (mmHg)"
        decimal blood_glucose_random "GDS (mg/dL)"
        decimal blood_glucose_fasting "GDP (mg/dL)"
        decimal cholesterol_total "Kolesterol (mg/dL)"
        decimal weight_kg
        decimal height_cm
        decimal bmi "IMT"
        boolean is_smoker
        json risk_factors_json "Kanker, Ginjal, dll."
        string satusehat_observation_id
    }

    TATALAKSANA_RECORDS {
        bigint id PK
        bigint patient_id FK
        string disease_type "Diabetes / Hipertensi / Gigi"
        string icd10_code "Contoh: E11.9, I10"
        string diagnosis_status "Tegak / Curiga"
        string medication_given "Nama obat yang diberikan"
        text non_pharmaco_education "Edukasi gaya hidup"
        string referral_faskes "RS Rujukan jika dirujuk"
        string status "Tertatalaksana / Belum / Dirujuk"
        datetime follow_up_date "Jadwal kontrol berikutnya"
    }

    SATUSEHAT_SYNC_LOGS {
        bigint id PK
        bigint patient_id FK
        string resource_type "Patient / Observation / Condition"
        string resource_id "ID FHIR di Kemenkes"
        string sync_direction "PULL / PUSH"
        string status "SUCCESS / FAILED"
        text payload_sent
        text response_received
        datetime synced_at
    }
```

---

## 2. Struktur Tabel Inti (Laravel Migrations Specification)

### A. Tabel `villages` (Data Master Desa / Kelurahan Wilayah Kerja)
* `id`: BigIncrements
* `code`: String (10), unique (Kode Desa Kemendagri)
* `name`: String (100) — *Contoh: Jiwan, Bukur, Sambirejo, Sukolilo, Kincang Wetan, Kwangsen, Metesih, Grobogan, Bedoho, Bibrik, Klagenserut, Ngetrep, Teguhan, Wayut*
* `district`: String (100), default 'Jiwan'
* `regency`: String (100), default 'Kab. Madiun'
* `province`: String (100), default 'Jawa Timur'
* `center_lat`: Decimal (10, 7)
* `center_lng`: Decimal (10, 7)
* `geojson_boundary`: LongText / JSON (Poligon koordinat untuk GIS Leaflet)

### B. Tabel `aggregate_disease_stats` (Penyimpan Data Dump ASIK)
* Menyimpan metrik per desa yang diimpor dari file Excel `Agregat-dewasa`, `Agregat-lansia`, `Tatalaksana Agregat 4 Prioritas`:
  * Kolom metrik: `total_screened`, `dm_total`, `dm_history`, `ht_total`, `lung_cancer_risk`, `kidney_disease_risk`, `dental_caries`, `dislipidemia`.
  * Digunakan langsung oleh API GIS untuk rendering peta warna (*Choropleth*) dalam milidetik tanpa perlu kalkulasi berat *on-the-fly*.

### C. Tabel `patients` (Master Patient Index / NIK Matching)
* `id`: BigIncrements
* `nik`: String (16), index, nullable (karena beberapa pasien dari lapangan awalnya *Belum diketahui*)
* `ihs_id`: String (50), index, nullable (ID dari SATUSEHAT Kemenkes)
* `name`: String (200), index
* `birth_date`: Date, index
* `gender`: Enum ('male', 'female')
* `village_id`: Foreign key ke `villages.id`
* `rt`: String (5), nullable
* `rw`: String (5), nullable
* `address_line`: Text, nullable
* `is_verified_ktp`: Boolean, default false (true jika sudah tervalidasi OCR)

---

## 3. Optimasi Indeks untuk Kueri Cepat
* Indeks komposit `(name, birth_date)` pada tabel `patients` untuk mendukung algoritma **Fuzzy Matching** saat menyambungkan data KTP OCR dengan data antrean tatalaksana ASIK yang belum memiliki NIK.
* Indeks spasial / B-Tree pada `village_id` dan `year` di tabel statistik untuk pemuatan peta GIS instan (< 100ms).
