# Spesifikasi Pemetaan Geospasial (GIS) Kecamatan Jiwan

Dokumen ini mendefinisikan layer peta spasial, data wilayah desa, indikator tematik, dan implementasi rendering peta pada **Next.js** dan **Laravel 11**.

---

## 1. Lingkup Wilayah Kerja (Puskesmas Jiwan, Kab. Madiun)

Puskesmas Jiwan mengampu **14 Desa / Kelurahan** di Kecamatan Jiwan:

| No | Nama Desa / Kelurahan | Karakteristik Wilayah | Koordinat Estimasi (Lat, Lng) |
| :--- | :--- | :--- | :--- |
| 1 | **Jiwan** | Pusat kecamatan, faskes induk, kepadatan tinggi | `-7.6042, 111.4883` |
| 2 | **Bukur** | Wilayah timur Jiwan, kasus skrining tinggi | `-7.6015, 111.5012` |
| 3 | **Sambirejo** | Klaster kasus Diabetes Melitus baru tertinggi | `-7.5921, 111.4925` |
| 4 | **Sukolilo** | Wilayah barat, cakupan skrining tinggi | `-7.6110, 111.4750` |
| 5 | **Kincang Wetan** | Wilayah industri & padat penduduk | `-7.6185, 111.4855` |
| 6 | **Kwangsen** | Wilayah penyangga | `-7.5980, 111.4720` |
| 7 | **Metesih** | Wilayah perbatasan | `-7.6250, 111.4910` |
| 8 | **Grobogan** | Wilayah agraris | `-7.6090, 111.5120` |
| 9 | **Bedoho** | Populasi balita & posyandu aktif | `-7.5850, 111.4830` |
| 10 | **Bibrik** | Wilayah utara | `-7.5820, 111.4950` |
| 11 | **Klagenserut** | Pemukiman pedesaan | `-7.6310, 111.4790` |
| 12 | **Ngetrep** | Wilayah selatan | `-7.6220, 111.4680` |
| 13 | **Teguhan** | Perbatasan Madiun Barat | `-7.5930, 111.4610` |
| 14 | **Wayut** | Wilayah perbatasan kabupaten | `-7.6150, 111.5200` |

---

## 2. Layer Tematik Peta (Choropleth Layer)

Frontend Next.js menyediakan *dropdown selector* untuk memilih layer indikator:

1. **Layer Diabetes Melitus (DM)**:
   * **Data**: `Gula Darah Akhir (Diabetes)` + `Memiliki Riwayat Diabetes`
   * **Skala Warna**:
     * 🟢 Hijau: 0 - 2 kasus per 1.000 penduduk
     * 🟡 Kuning: 3 - 6 kasus per 1.000 penduduk
     * 🔴 Merah: $\ge 7$ kasus per 1.000 penduduk (Contoh: Desa Sambirejo & Desa Jiwan)
2. **Layer Hipertensi (Tekanan Darah Tinggi)**:
   * **Data**: `Diagnosis Hipertensi` dari file CKG Dewasa & Tatalaksana 4 Prioritas.
3. **Layer Risiko Kanker Paru & Perokok**:
   * **Data**: `Penapisan Risiko Kanker Paru` dan persentase perokok aktif per desa.
4. **Layer Kesenjangan Tatalaksana (*Care Gap Index*)**:
   * **Formula**: $\text{Gap} = \frac{\text{Jumlah Kasus Abnormal} - \text{Kasus Tertatalaksana}}{\text{Jumlah Kasus Abnormal}} \times 100\%$
   * Menunjukkan desa mana yang paling banyak pasien sakit tetapi belum sempat diobati / kontrol ke Puskesmas.

---

## 3. Format Data API (GeoJSON Response)

Endpoint Laravel: `GET /api/v1/gis/jiwan-choropleth?indicator=diabetes&year=2026`

Contoh respons JSON:
```json
{
  "type": "FeatureCollection",
  "metadata": {
    "indicator": "diabetes",
    "faskes": "Puskesmas Jiwan",
    "updated_at": "2026-11-20"
  },
  "features": [
    {
      "type": "Feature",
      "properties": {
        "village_id": 3,
        "name": "Sambirejo",
        "total_screened": 645,
        "cases_count": 18,
        "prevalence_rate": 2.79,
        "risk_level": "HIGH",
        "color": "#ef4444"
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [ [111.485, -7.590], [111.498, -7.591], [111.496, -7.598], [111.484, -7.597], [111.485, -7.590] ]
        ]
      }
    }
  ]
}
```

---

## 4. Implementasi Peta di Next.js (Leaflet / MapLibre)

* Komponen: `src/components/gis/JiwanMap.tsx`
* Menggunakan React-Leaflet dengan *Tile Layer* OpenStreetMap / CartoDB Positron yang bersih dan profesional.
* Dilengkapi *Tooltip Hover* (menampilkan statistik instan saat mouse digerakkan ke atas wilayah desa) dan *Popup Click* untuk rincian rekomendasi intervensi nakes.
