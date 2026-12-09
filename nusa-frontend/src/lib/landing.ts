export interface JadwalItem {
  hari: string;
  jam: string;
  kuota: string;
}

export interface AlurItem {
  step: string;
  title: string;
  desc: string;
}

export interface LandingSettings {
  brand_name: string;
  brand_subtitle: string;
  logo_url: string;
  hero_bg_url: string;
  page_bg_url: string;
  hero_badge: string;
  hero_title: string;
  hero_highlight: string;
  hero_description: string;
  hero_cta_primary: string;
  hero_cta_secondary: string;
  hero_stat_1_label: string;
  hero_stat_1_value: string;
  hero_stat_2_label: string;
  hero_stat_2_value: string;
  hero_stat_3_label: string;
  hero_stat_3_value: string;
  jadwal_title: string;
  jadwal_subtitle: string;
  jadwal_items: JadwalItem[];
  alur_items: AlurItem[];
  portal_badge: string;
  portal_title: string;
  portal_desc: string;
  footer_title: string;
  footer_subtitle: string;
}

export const DEFAULT_LANDING_SETTINGS: LandingSettings = {
  brand_name: "NUSA Sehati",
  brand_subtitle: "Kab. Madiun • Jiwan",
  logo_url: "/nusa-logo.jpg",
  hero_bg_url: "/nusa-hero-bg.jpg",
  page_bg_url: "/nusa-bg.jpg",
  hero_badge: "Dinas Kesehatan Kab. Madiun • NUSA Sehati",
  hero_title: "Cek Kesehatan Gratis & Deteksi Dini TBC",
  hero_highlight: "Kabupaten Madiun",
  hero_description:
    "Portal layanan kesehatan masyarakat terintegrasi SATUSEHAT. Lakukan Cek Mandiri TBC, lihat jadwal Puskesmas Jiwan, dan pantau peta sebaran kesehatan di 15 Kecamatan Kabupaten Madiun.",
  hero_cta_primary: "Cek Mandiri TBC Sekarang",
  hero_cta_secondary: "Login Petugas / Admin",
  hero_stat_1_label: "Sasaran CKG",
  hero_stat_1_value: "449.035",
  hero_stat_2_label: "Wilayah GIS",
  hero_stat_2_value: "15 Kec.",
  hero_stat_3_label: "Kuota Harian",
  hero_stat_3_value: "500/hr",
  jadwal_title: "Jadwal Layanan CKG",
  jadwal_subtitle: "Puskesmas Jiwan (Kab. Madiun)",
  jadwal_items: [
    { hari: "Senin - Kamis", jam: "08.00 - 15.00 WIB", kuota: "500 Peserta/Hari" },
    { hari: "Jumat - Sabtu", jam: "08.00 - 15.00 WIB", kuota: "500 Peserta/Hari" },
    { hari: "Minggu", jam: "08.00 - 16.00 WIB", kuota: "500 Peserta/Hari" },
  ],
  alur_items: [
    {
      step: "01",
      title: "Bawa e-KTP Asli",
      desc: "Datang ke Puskesmas Jiwan atau Posyandu membawa e-KTP. Pendaftaran dilakukan 2 detik tanpa isi formulir berulang.",
    },
    {
      step: "02",
      title: "Cek Kesehatan Gratis (CKG)",
      desc: "Pemeriksaan tekanan darah, gula darah, indeks massa tubuh, serta skrining faktor risiko sesuai kelompok usia.",
    },
    {
      step: "03",
      title: "Cek Mandiri & Toraks TBC",
      desc: "Lakukan skrining gejala atau unggah foto rontgen toraks untuk deteksi dini TB Paru serta tindak lanjut cepat.",
    },
    {
      step: "04",
      title: "Terhubung ke SATUSEHAT",
      desc: "Hasil pemeriksaan tercatat otomatis pada rekam medis nasional SATUSEHAT dan dipetakan untuk program pencegahan daerah.",
    },
  ],
  portal_badge: "Khusus Pegawai Kesehatan & Admin",
  portal_title: "Portal Pengelolaan Petugas Puskesmas & Admin Dinas Kesehatan",
  portal_desc:
    "Seluruh hasil Cek Mandiri TBC, pendaftaran e-KTP OCR, Tatalaksana Pasien, Sinkronisasi SATUSEHAT, dan pengaturan .env dikelola secara aman oleh petugas kesehatan & administrator setelah login.",
  footer_title: "NUSA Sehati • Dinas Kesehatan Kab. Madiun",
  footer_subtitle: "Puskesmas Jiwan • Terintegrasi SATUSEHAT Kemenkes RI (IHS: 1000122846)",
};

export function resolveLandingMediaUrl(url: string | undefined, fallback: string): string {
  const val = (url || "").trim();
  if (!val) return fallback;
  if (val.startsWith("/api/v1/")) {
    const apiBase = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1").replace(/\/api\/v1\/?$/, "");
    return `${apiBase}${val}`;
  }
  return val;
}
