# Spesifikasi Integrasi SATUSEHAT Kemenkes (HL7 FHIR)

Dokumen ini adalah panduan teknis implementasi modul klien SATUSEHAT pada backend **Laravel 11** NUSA Health AI, sesuai standar resmi Digital Transformation Office (DTO) Kementerian Kesehatan RI.

---

## 1. Identitas Faskes & Konfigurasi Lingkungan

Konfigurasi disimpan pada file `.env` Laravel:

```env
# SATUSEHAT Configuration (Puskesmas Jiwan)
SATUSEHAT_ENV=production           # Atau 'staging' untuk sandbox uji coba
SATUSEHAT_AUTH_URL=https://api-satusehat.kemkes.go.id/oauth2/v1
SATUSEHAT_FHIR_URL=https://api-satusehat.kemkes.go.id/fhir-r4/v1

SATUSEHAT_CLIENT_ID=your_client_id_here
SATUSEHAT_CLIENT_SECRET=your_client_secret_here
SATUSEHAT_ORG_ID=1000122846       # IHS Organization ID Puskesmas Jiwan
```

---

## 2. Alur Autentikasi (OAuth 2.0 Client Credentials)

Backend Laravel menggunakan *Service Class* `App\Services\SatuSehatService` untuk me-manage token akses:

```
[NUSA Backend] ──── POST /oauth2/v1/accesstoken ────> [SATUSEHAT Auth]
               <─── 200 OK (access_token, 3600s) ───
```

Token disimpan di Cache Laravel (`Cache::remember('satusehat_token', 3500, ...)`) agar tidak meminta token berulang kali setiap kali ada request.

---

## 3. Mapping Resource FHIR Utama

### A. Resource `Patient` (Pencarian / Validasi NIK Pasien)
Digunakan setelah pemindaian KTP OCR untuk memeriksa apakah pasien sudah terdaftar di database nasional SATUSEHAT:

* **Endpoint**: `GET /fhir-r4/v1/Patient?identifier=https://fhir.kemkes.go.id/id/nik|{NIK}`
* **Header**: `Authorization: Bearer {access_token}`
* **Respons Data Kemenkes**:
  * `entry[0].resource.id`: Nomor IHS Pasien (misal: `P10001234567`)
  * `entry[0].resource.name[0].text`: Nama resmi sesuai Dukcapil
  * `entry[0].resource.birthDate`: Tanggal lahir
  * `entry[0].resource.address`: Alamat domisili lengkap

---

### B. Resource `Observation` (Tarik Hasil Skrining Gula Darah / Diabetes)
Untuk mengambil riwayat hasil skrining gula darah yang pernah dilakukan di Puskesmas:

* **Endpoint**: `GET /fhir-r4/v1/Observation?subject={IHS_PATIENT_ID}&code=1558-6`
* **Standar Kode Laboratorium (LOINC)**:
  * `1558-6`: Gula Darah Sewaktu (GDS) / Fasting Glucose
  * `8480-6`: Tekanan Darah Sistolik
  * `8462-4`: Tekanan Darah Diastolik
  * `2093-3`: Kolesterol Total
* **Data yang Disimpan ke NUSA**:
  * `valueQuantity.value`: Nilai numerik (contoh: 210)
  * `valueQuantity.unit`: Satuan (contoh: mg/dL)
  * `effectiveDateTime`: Waktu pemeriksaan dilakukan

---

### C. Resource `Condition` (Tarik Riwayat Diagnosis Penyakit)
Untuk mendeteksi apakah pasien sudah pernah terdiagnosa Diabetes Melitus atau Hipertensi:

* **Endpoint**: `GET /fhir-r4/v1/Condition?subject={IHS_PATIENT_ID}`
* **Standar Kode Diagnosis (ICD-10)**:
  * `E11.9`: Non-insulin-dependent diabetes mellitus without complications (DM Tipe 2)
  * `I10`: Essential (primary) hypertension (Hipertensi)
  * `K02.9`: Dental caries (Karies Gigi)

---

## 4. Mekanisme Sinkronisasi Dua Arah (*Two-Way Sync*)

1. **PULL (Tarik Data)**:
   * Saat nakes membuka rekam medis pasien di NUSA Frontend, NUSA Backend mengecek apakah data di SATUSEHAT lebih baru dari database lokal. Jika ya, data lokal diperbarui otomatis.
2. **PUSH (Kirim Data Baru)**:
   * Saat nakes menyimpan hasil skrining CKG baru di NUSA, NUSA menyimpan ke database lokal terlebih dahulu (agar UI tidak *lag*), lalu membuat antrean latar belakang (*Laravel Queue / Jobs*) untuk mengirimkan *bundle* `Observation` dan `Condition` baru ke SATUSEHAT.
   * Dengan cara ini, petugas tidak perlu membuka aplikasi ASIK Kemenkes untuk mengulang input.

---

## 5. Mode Cadangan (*Fallback Mode*): Ingestion Excel ASIK
Jika koneksi internet Puskesmas ke server Kemenkes sedang lambat/gangguan (*timeout*):
* NUSA beralih otomatis ke data *cache* lokal.
* Tersedia tombol manual **"Import File ASIK"** untuk membaca Excel bulanan yang sudah diunduh sebelumnya ke dalam database NUSA tanpa ketergantungan API *live*.
