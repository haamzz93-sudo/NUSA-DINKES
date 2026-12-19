"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { animate, stagger } from "motion";
import { ArrowRight, Calendar, LogIn, Stethoscope, HeartPulse } from "lucide-react";

type CharSpec = {
  role: "doctor" | "nurse" | "rad" | "kader" | "patient_phone" | "patient_ktp" | "elder" | "youth" | "mask";
  hair: "short" | "hijab" | "peci" | "bob" | "parted";
  glasses?: boolean;
  mask?: boolean;
  shirt: string;
  accent: string;
  skin: string;
};

function makeCharacterSvg(c: CharSpec): string {
  const hairBack =
    c.hair === "hijab"
      ? `<path d="M84 96 C84 52 156 52 156 96 C160 120 166 138 166 154 C150 166 90 166 74 154 C74 138 80 120 84 96 Z" fill="${c.accent}" stroke="#171717" stroke-width="4" stroke-linejoin="round"/>
         <path d="M86 142 C102 154 138 154 154 142" fill="none" stroke="#171717" stroke-width="2.2" stroke-opacity="0.35" stroke-linecap="round"/>`
      : c.hair === "bob"
      ? `<path d="M82 95 C82 48 158 48 158 95 C160 120 160 134 155 144 C147 148 140 141 138 130 L102 130 C100 141 93 148 85 144 C80 134 80 120 82 95 Z" fill="#171717" stroke="#171717" stroke-width="3" stroke-linejoin="round"/>`
      : "";

  const hairTop =
    c.hair === "hijab"
      ? `<path d="M90 92 C92 66 148 66 150 92 C145 78 130 74 118 76 C106 74 95 78 90 92 Z" fill="${c.accent}" stroke="#171717" stroke-width="3.2" stroke-linejoin="round"/>
         <path d="M94 116 C98 132 110 139 120 139 C130 139 142 132 146 116 C146 128 138 148 120 150 C102 148 94 128 94 116 Z" fill="${c.accent}" stroke="#171717" stroke-width="3" stroke-linejoin="round"/>`
      : c.hair === "peci"
      ? `<path d="M92 84 C94 60 146 60 148 84 Z" fill="#171717" stroke="#171717" stroke-width="4" stroke-linejoin="round"/>`
      : c.hair === "parted"
      ? `<path d="M88 89 C89 56 151 56 152 87 C139 74 114 72 88 89 Z" fill="#171717" stroke="#171717" stroke-width="1.5" stroke-linejoin="round"/>`
      : c.hair === "bob"
      ? `<path d="M85 95 C85 57 155 57 155 95 C148 77 128 73 114 78 C101 82 92 86 85 95 Z" fill="#171717" stroke="#171717" stroke-width="2" stroke-linejoin="round"/>`
      : `<path d="M88 89 C91 58 149 58 152 89 C137 77 103 77 88 89 Z" fill="#171717" stroke="#171717" stroke-width="1.5" stroke-linejoin="round"/>`;

  const faceDetails = c.mask
    ? `<rect x="101" y="103" width="38" height="22" rx="7" fill="#ffffff" stroke="#171717" stroke-width="3"/>
       <path d="M106 111 H134 M106 117 H134" stroke="#7a868c" stroke-width="2" stroke-linecap="round"/>
       <path d="M93 106 L101 109 M147 106 L139 109" stroke="#171717" stroke-width="2.2"/>`
    : `<path d="M111 117 Q120 124 129 117" fill="none" stroke="#171717" stroke-width="3" stroke-linecap="round"/>`;

  const glasses = c.glasses
    ? `<rect x="98" y="88" width="18" height="13" rx="4" fill="none" stroke="#171717" stroke-width="2.8"/>
       <rect x="124" y="88" width="18" height="13" rx="4" fill="none" stroke="#171717" stroke-width="2.8"/>
       <path d="M116 94 H124" stroke="#171717" stroke-width="2.6"/>`
    : "";

  let prop = "";
  if (c.role === "doctor") {
    prop = `
      <path d="M100 144 C96 172 104 196 120 198 C136 196 144 172 140 144" fill="none" stroke="#171717" stroke-width="4" stroke-linecap="round"/>
      <circle cx="120" cy="202" r="7" fill="#e03153" stroke="#171717" stroke-width="3"/>
      <rect x="136" y="168" width="16" height="11" rx="2.5" fill="#e03153" stroke="#171717" stroke-width="2.5"/>
    `;
  } else if (c.role === "nurse") {
    prop = `
      <rect x="148" y="172" width="32" height="42" rx="5" fill="#ffffff" stroke="#171717" stroke-width="3.5"/>
      <rect x="157" y="168" width="14" height="7" rx="2" fill="#e03153" stroke="#171717" stroke-width="2.5"/>
      <path d="M155 186 H173 M155 195 H173 M155 204 H167" stroke="#7a868c" stroke-width="2.8" stroke-linecap="round"/>
    `;
  } else if (c.role === "rad") {
    prop = `
      <rect x="142" y="160" width="48" height="58" rx="6" fill="#171717" stroke="#ffffff" stroke-width="2.2"/>
      <rect x="145" y="163" width="42" height="52" rx="4" fill="#1c2128" stroke="#30363d" stroke-width="1"/>
      <line x1="166" y1="167" x2="166" y2="210" stroke="#9aa4b2" stroke-width="2.4" stroke-linecap="round" stroke-opacity="0.75"/>
      <path d="M166 171 C156 171 149 178 149 189 C149 200 153 207 161 206 C163 205 164 198 164 188 C164 180 165 174 166 171 Z" fill="#cbd5e1" fill-opacity="0.45" stroke="#e7e9eb" stroke-width="1.2"/>
      <path d="M166 171 C176 171 183 178 183 189 C183 200 179 207 171 206 C169 205 168 198 168 188 C168 180 167 174 166 171 Z" fill="#cbd5e1" fill-opacity="0.45" stroke="#e7e9eb" stroke-width="1.2"/>
      <path d="M151 179 Q158 176 164 179 M150 186 Q158 183 164 186 M151 193 Q158 190 164 193 M153 200 Q158 197 163 200" stroke="#f1f5f9" stroke-width="1.1" stroke-opacity="0.7" fill="none"/>
      <path d="M181 179 Q174 176 168 179 M182 186 Q174 183 168 186 M181 193 Q174 190 168 193 M179 200 Q174 197 169 200" stroke="#f1f5f9" stroke-width="1.1" stroke-opacity="0.7" fill="none"/>
      <circle cx="174" cy="182" r="5" fill="#e03153" fill-opacity="0.45"/>
      <circle cx="174" cy="182" r="2.6" fill="#e03153"/>
    `;
  } else if (c.role === "kader") {
    prop = `
      <path d="M92 146 L108 146 L112 238 L80 238 Z" fill="#e03153" stroke="#171717" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M148 146 L132 146 L128 238 L160 238 Z" fill="#e03153" stroke="#171717" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="148" y="176" width="28" height="36" rx="4" fill="#fde8ec" stroke="#171717" stroke-width="3"/>
      <path d="M155 190 H169 M162 183 V197" stroke="#e03153" stroke-width="3" stroke-linecap="round"/>
    `;
  } else if (c.role === "patient_phone") {
    prop = `
      <rect x="148" y="174" width="26" height="42" rx="5" fill="#171717" stroke="#171717" stroke-width="3"/>
      <rect x="152" y="180" width="18" height="28" rx="2" fill="#ffffff"/>
      <circle cx="161" cy="192" r="5" fill="#e03153"/>
      <path d="M155 202 H167" stroke="#7a868c" stroke-width="2.2" stroke-linecap="round"/>
    `;
  } else if (c.role === "patient_ktp") {
    prop = `
      <rect x="144" y="182" width="38" height="25" rx="4" fill="#e7e9eb" stroke="#171717" stroke-width="3"/>
      <rect x="149" y="187" width="9" height="11" rx="1.5" fill="#e03153"/>
      <path d="M162 190 H176 M162 196 H174" stroke="#171717" stroke-width="2.4" stroke-linecap="round"/>
    `;
  } else if (c.role === "elder") {
    prop = `
      <rect x="146" y="176" width="32" height="38" rx="5" fill="#ffffff" stroke="#171717" stroke-width="3"/>
      <path d="M154 192 H170 M162 184 V200" stroke="#e03153" stroke-width="3.2" stroke-linecap="round"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280">
    <g stroke="#ffffff" stroke-width="14" stroke-linejoin="round" stroke-linecap="round" fill="#ffffff">
      <path d="M62 246 C64 176 82 144 120 144 C158 144 176 176 178 246 Z"/>
      <circle cx="120" cy="96" r="32"/>
      ${c.hair === "hijab" ? '<path d="M84 96 C84 52 156 52 156 96 C160 120 166 138 166 154 C150 166 90 166 74 154 C74 138 80 120 84 96 Z"/>' : c.hair === "bob" ? '<path d="M82 95 C82 48 158 48 158 95 C160 120 160 134 155 144 Q120 152 85 144 C80 134 80 120 82 95 Z"/>' : ""}
    </g>
    ${hairBack}
    <path d="M62 246 C64 176 82 144 120 144 C158 144 176 176 178 246 Z" fill="${c.shirt}" stroke="#171717" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M104 144 L120 162 L136 144" fill="none" stroke="#171717" stroke-width="4" stroke-linejoin="round"/>
    ${c.hair === "hijab" ? "" : `<rect x="111" y="124" width="18" height="24" rx="8" fill="${c.skin}" stroke="#171717" stroke-width="4"/>`}
    <circle cx="120" cy="96" r="30" fill="${c.skin}" stroke="#171717" stroke-width="4.5"/>
    ${hairTop}
    <circle cx="107" cy="95" r="3.2" fill="#171717"/>
    <circle cx="133" cy="95" r="3.2" fill="#171717"/>
    <ellipse cx="100" cy="106" rx="5.5" ry="3" fill="#e03153" fill-opacity="0.16"/>
    <ellipse cx="140" cy="106" rx="5.5" ry="3" fill="#e03153" fill-opacity="0.16"/>
    <path d="M119 98 L117 107 L122 108" fill="none" stroke="#171717" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    ${glasses}
    ${faceDetails}
    ${prop}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const CHAR_SPECS: CharSpec[] = [
  // 1. Dokter cowok (jas putih + stetoskop + kacamata)
  { role: "doctor", hair: "short", glasses: true, shirt: "#ffffff", accent: "#e03153", skin: "#f6d7c1" },
  // 2. Warga cek TBC mandiri wanita (bermasker + HP)
  { role: "patient_phone", hair: "bob", mask: true, shirt: "#e7e9eb", accent: "#e03153", skin: "#f3cfb6" },
  // 3. Nakes cowok (scrub slate-grey + clipboard)
  { role: "nurse", hair: "parted", shirt: "#e7e9eb", accent: "#7a868c", skin: "#f1caa9" },
  // 4. Orang tua / lansia pria cek CKG (peci + kacamata + kartu CKG)
  { role: "elder", hair: "peci", glasses: true, shirt: "#e7e9eb", accent: "#7a868c", skin: "#ecc3a5" },
  // 5. Kader Posyandu wanita (rompi crimson + kotak P3K)
  { role: "kader", hair: "bob", shirt: "#ffffff", accent: "#7a868c", skin: "#f3cfb6" },
  // 6. Dokter cewek bawa film thorax X-Ray
  { role: "rad", hair: "bob", glasses: true, shirt: "#ffffff", accent: "#e03153", skin: "#f5d3bc" },
  // 7. Warga wanita daftar CKG (bawa e-KTP)
  { role: "patient_ktp", hair: "bob", shirt: "#fde8ec", accent: "#171717", skin: "#f5d3bc" },
  // 8. Warga cek TBC mandiri pria (bermasker + HP)
  { role: "patient_phone", hair: "short", mask: true, shirt: "#e7e9eb", accent: "#171717", skin: "#ecc3a5" },
  // 9. Dokter cewek (jas putih + stetoskop)
  { role: "doctor", hair: "bob", glasses: true, shirt: "#ffffff", accent: "#7a868c", skin: "#f6d7c1" },
  // 10. Nakes cewek (scrub soft rose + clipboard)
  { role: "nurse", hair: "bob", mask: true, shirt: "#fde8ec", accent: "#e03153", skin: "#f6d7c1" },
  // 11. Nakes cewek (tanpa masker + clipboard)
  { role: "nurse", hair: "bob", shirt: "#e7e9eb", accent: "#7a868c", skin: "#f3cfb6" },
  // 12. Orang tua / lansia wanita cek CKG (kacamata + kartu CKG)
  { role: "elder", hair: "bob", glasses: true, shirt: "#e7e9eb", accent: "#7a868c", skin: "#f3cfb6" },
  // 13. Radiografer pria bawa film thorax X-Ray (bermasker)
  { role: "rad", hair: "short", mask: true, shirt: "#e7e9eb", accent: "#171717", skin: "#f1caa9" },
  // 14. Warga pria dewasa daftar CKG (bawa e-KTP)
  { role: "patient_ktp", hair: "parted", shirt: "#e7e9eb", accent: "#7a868c", skin: "#ecc3a5" },
  // 15. Dokter senior pria (jas putih + stetoskop)
  { role: "doctor", hair: "parted", glasses: true, shirt: "#ffffff", accent: "#7a868c", skin: "#ecc3a5" },
  // 16. Remaja / pemuda cek kesehatan (bermasker + HP)
  { role: "youth", hair: "parted", mask: true, shirt: "#fde8ec", accent: "#e03153", skin: "#f6d7c1" },
];

const PEEPS = CHAR_SPECS.map(makeCharacterSvg);

export type PatientSignal = {
  tag: string;
  tc: "caution" | "route" | "plain";
  signal: string;
  lab: string;
  line: string;
  rtag: string;
  rc: "caution" | "route" | "plain";
  reply: string;
};

const NUSA_SIGNALS: PatientSignal[] = [
  {
    tag: "Gejala TBC",
    tc: "caution",
    signal: "Warga Kec. Jiwan lapor batuk ≥ 2 minggu",
    lab: "AI · MedGemma 2",
    line: "Mengirim triase X-Ray & rujukan Puskesmas —",
    rtag: "dr. Paru",
    rc: "route",
    reply: "Sesuai — jadwalkan tes dahak TCM hari ini",
  },
  {
    tag: "X-Ray Toraks",
    tc: "route",
    signal: "Mobil Rontgen unggah foto toraks PA",
    lab: "CNN · DenseNet121",
    line: "Infiltrat apeks terdeteksi (Skor 61.5%) —",
    rtag: "Terverifikasi",
    rc: "route",
    reply: "Masuk Poli DOTS & Peta GIS Kab. Madiun",
  },
  {
    tag: "e-KTP OCR",
    tc: "plain",
    signal: "Pasien scan e-KTP 2 detik di loket",
    lab: "OCR · SATUSEHAT",
    line: "NIK & riwayat CKG otomatis tersinkron —",
    rtag: "Nakes",
    rc: "route",
    reply: "Siap periksa tanpa antre panjang",
  },
  {
    tag: "Cek Mandiri",
    tc: "caution",
    signal: "Pasien Desa Sambirejo kirim foto rontgen",
    lab: "Hybrid · Gemini × CNN",
    line: "Indikasi TB Paru Aktif (Confidence 92%) —",
    rtag: "Klaster 4",
    rc: "caution",
    reply: "Petugas segera hubungi kontak serumah",
  },
];

const CSS = `
.nch{--base:#f5f6f7;--c1:#e7e9eb;--c2:#b8bcb3;--c3:#e7e9eb;--c4:#f5f6f7;--ac:224,49,83;--route2:#c82646;--tint:#fde8ec;--rline:rgba(224,49,83,.2);--route:rgb(var(--ac));--panel:#ffffff;--ink:#171717;--ink2:#7a868c;--muted:#7a868c}
.dark .nch{--base:#09090b;--c1:#18181b;--c2:#27272a;--c3:#18181b;--c4:#09090b;--ac:224,49,83;--route2:#f43f5e;--tint:rgba(224,49,83,.18);--rline:rgba(224,49,83,.28);--route:rgb(var(--ac));--panel:#18181b;--ink:#f4f4f5;--ink2:#a1a1aa;--muted:#a1a1aa;border-bottom-color:rgba(63,63,70,.55)}
.nch,.nch *{box-sizing:border-box}
.nch{position:relative;width:100%;height:100svh;min-height:620px;max-height:820px;overflow:hidden;background:var(--base);color:var(--ink);font-family:var(--font-poppins),sans-serif;-webkit-font-smoothing:antialiased;border-bottom:1px solid rgba(184,188,179,.55);transition:background-color .25s ease,color .25s ease}
.nch a{text-decoration:none}
.nch .bg{position:absolute;inset:0;overflow:hidden;background:var(--base)}
.nch .bg i{position:absolute;border-radius:50%;filter:blur(80px);opacity:.26;will-change:transform}
.nch .b1{left:-14%;top:48%;width:58%;height:84%;background:var(--c1);animation:nch-d1 24s ease-in-out infinite alternate}
.nch .b2{left:24%;top:58%;width:54%;height:76%;background:var(--c2);animation:nch-d2 28s ease-in-out infinite alternate}
.nch .b3{right:-16%;top:42%;width:56%;height:88%;background:var(--c3);animation:nch-d3 26s ease-in-out infinite alternate}
.nch .b4{left:52%;top:52%;width:26%;height:36%;background:var(--c4);animation:nch-d2 20s ease-in-out infinite alternate-reverse}
.nch .dome{position:absolute;left:-28%;right:-28%;top:-52%;height:112%;border-radius:50%;background:radial-gradient(closest-side,#fff 64%,rgba(255,255,255,.86) 78%,rgba(255,255,255,0) 100%)}
.dark .nch .dome{background:radial-gradient(closest-side,#111114 62%,rgba(17,17,20,.82) 78%,rgba(9,9,11,0) 100%)}
.nch .hgrid{position:absolute;inset:0;background-size:56px 56px;background-image:linear-gradient(to right,rgba(23,23,23,.042) 1px,transparent 1px),linear-gradient(to bottom,rgba(23,23,23,.042) 1px,transparent 1px);mask-image:radial-gradient(ellipse 88% 78% at 50% 44%,black 30%,transparent 100%);-webkit-mask-image:radial-gradient(ellipse 88% 78% at 50% 44%,black 30%,transparent 100%)}
.dark .nch .hgrid{background-image:linear-gradient(to right,rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.045) 1px,transparent 1px)}
.nch .giant{position:absolute;left:50%;top:50%;transform:translate(-50%,-45%);white-space:nowrap;font-size:15.5vw;line-height:.8;font-weight:900;letter-spacing:-.05em;color:transparent;-webkit-text-stroke:1px rgba(23,23,23,.055);background:linear-gradient(180deg,rgba(23,23,23,.075) 0%,transparent 75%);-webkit-background-clip:text;background-clip:text;pointer-events:none;user-select:none}
.dark .nch .giant{-webkit-text-stroke:1px rgba(255,255,255,.055);background:linear-gradient(180deg,rgba(255,255,255,.075) 0%,transparent 75%);-webkit-background-clip:text;background-clip:text}
.nch .grain{position:absolute;inset:0;width:100%;height:100%;opacity:.04}
@keyframes nch-d1{to{transform:translate(9%,-7%) scale(1.08)}}
@keyframes nch-d2{to{transform:translate(-8%,-5%) scale(1.1)}}
@keyframes nch-d3{to{transform:translate(-7%,6%) scale(1.06)}}
.nch .fx{position:absolute;z-index:3;left:0;top:0;width:100%;height:100%;pointer-events:none}
.nch .hero{position:absolute;z-index:6;left:0;right:0;top:clamp(82px,11.5vh,108px);text-align:center;padding:0 20px}
.nch h1{margin:0 auto;max-width:920px;font-size:clamp(32px,4.4vw,58px);line-height:1.08;letter-spacing:-0.03em;font-weight:700;color:var(--ink)}
.nch h1 .w{display:inline-block}
.nch h1 em{font-style:normal;color:var(--route)}
.nch .ph{position:relative;white-space:nowrap}
.nch .ph::after{content:"";position:absolute;z-index:-1;left:-.04em;right:-.04em;bottom:.08em;height:.28em;border-radius:.08em;background:var(--rline);transform:scaleX(0);transform-origin:0 50%;opacity:0}
.nch .ph.hit::after{animation:nch-mark 1.8s cubic-bezier(.5,0,.2,1)}
.nch .ph.lit::after{transform:none;opacity:1}
@keyframes nch-mark{0%{transform:scaleX(0);opacity:1}28%{transform:scaleX(1);opacity:1}76%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}
.nch .lead{max-width:720px;margin:12px auto 0;font-size:clamp(13px,1.25vw,15.5px);line-height:1.6;color:var(--muted)}
.nch .ctas{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:18px}
.nch .btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:42px;padding:0 18px;border-radius:999px;border:1px solid #b8bcb3;background:#fff;color:var(--ink);font-size:13px;font-weight:600;transition:background .2s,transform .3s cubic-bezier(.3,1.6,.5,1),box-shadow .3s}
.nch .btn:hover{background:#e7e9eb;transform:translateY(-1px)}
.dark .nch .btn{border-color:#3f3f46;background:#18181b;color:#f4f4f5}
.dark .nch .btn:hover{background:#27272a}
.nch .btn.pri{border-color:transparent;background:var(--route);color:#fff;box-shadow:0 12px 26px -10px rgba(var(--ac),.65)}
.nch .btn.pri:hover{background:var(--route2);transform:translateY(-1px);box-shadow:0 16px 32px -10px rgba(var(--ac),.75)}
.dark .nch .btn.pri{background:var(--route);color:#fff}
.dark .nch .btn.pri:hover{background:var(--route2)}
.nch .beacon{position:absolute;z-index:5;left:50%;top:352px;width:50px;height:50px;margin-left:-25px}
.nch .btile{width:100%;height:100%;border-radius:16px;background:var(--route);display:grid;place-items:center;color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 0 0 5px rgba(255,255,255,.72),0 0 0 6px rgba(var(--ac),.18),0 18px 34px -12px rgba(var(--ac),.65)}
.dark .nch .btile{box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 0 0 5px rgba(24,24,27,.82),0 0 0 6px rgba(var(--ac),.35),0 18px 34px -12px rgba(var(--ac),.65)}
.nch .compose{position:absolute;z-index:5;left:50%;top:412px;pointer-events:none}
.nch .cen{position:absolute;left:0;top:0;transform:translateX(-50%);width:max-content}
.nch .cbox{display:flex;align-items:center;gap:8px;height:30px;padding:0 13px 0 5px;border-radius:999px;background:rgba(255,255,255,.95);border:1px solid rgba(184,188,179,.65);box-shadow:0 14px 30px -14px rgba(23,23,23,.35);font-size:12.5px;white-space:nowrap;transform:scale(0);transform-origin:50% 0}
.dark .nch .cbox{background:rgba(24,24,27,.94);border-color:rgba(63,63,70,.85);color:#f4f4f5;box-shadow:0 14px 30px -14px rgba(0,0,0,.65)}
.nch .cbox .lab{height:20px;padding:0 8px;border-radius:999px;background:var(--tint);color:var(--route2);font:600 10.5px/20px var(--font-mono),monospace}
.nch .caret{width:1.5px;height:14px;margin-left:-6px;background:var(--route);animation:nch-blink 1s steps(1) infinite}
@keyframes nch-blink{50%{opacity:0}}
.nch .crowd{position:absolute;z-index:2;left:0;right:0;bottom:0;height:clamp(215px,34vh,300px);pointer-events:none}
.nch .pw{position:absolute;left:0}
.nch .pe{width:100%;height:100%;will-change:transform;transform-origin:50% 88%}
.nch .hp{position:relative;width:100%;height:100%}
.nch .pw img{display:block;width:100%;height:100%;transition:filter .45s,transform .5s cubic-bezier(.3,1.6,.5,1)}
.nch .ok{position:absolute;left:64%;top:8%;width:24px;height:24px;border-radius:50%;background:var(--route);box-shadow:0 0 0 2.5px #fff,0 6px 12px -4px rgba(var(--ac),.6);display:grid;place-items:center;transform:scale(0);transition:transform .45s cubic-bezier(.3,1.7,.5,1)}
.nch .ok svg{width:13px;height:13px}
.nch .pw.done .ok{transform:scale(1)}
.nch .tip{position:absolute;z-index:4;left:0;top:0;pointer-events:none;will-change:transform}
.nch .tip .cen{top:auto;bottom:0}
.nch .tbox{position:relative;display:flex;align-items:center;gap:8px;height:36px;padding:0 13px 0 7px;border-radius:12px;background:var(--panel);border:1px solid rgba(184,188,179,.75);box-shadow:0 18px 40px -16px rgba(23,23,23,.35),0 2px 6px -2px rgba(23,23,23,.1);font-size:12.5px;font-weight:600;white-space:nowrap;transform:scale(0);transform-origin:50% 100%;color:var(--ink)}
.dark .nch .tbox{border-color:rgba(63,63,70,.85);box-shadow:0 18px 40px -16px rgba(0,0,0,.65),0 2px 6px -2px rgba(0,0,0,.4)}
.nch .tbox::after{content:"";position:absolute;left:50%;bottom:-5px;width:9px;height:9px;margin-left:-5px;background:var(--panel);border-right:1px solid rgba(184,188,179,.75);border-bottom:1px solid rgba(184,188,179,.75);transform:rotate(45deg)}
.dark .nch .tbox::after{border-right-color:rgba(63,63,70,.85);border-bottom-color:rgba(63,63,70,.85)}
.nch .tbox.reply{font-weight:500}
.nch .tg{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:6px;font-size:11px;font-weight:600}
.nch .tg.caution{color:#171717;background:#e7e9eb}
.dark .nch .tg.caution{color:#f4f4f5;background:#27272a}
.nch .tg.route{color:#fff;background:#e03153}
.nch .tg.plain{color:#171717;background:#e7e9eb;border:1px solid #b8bcb3}
.dark .nch .tg.plain{color:#e4e4e7;background:#27272a;border-color:#3f3f46}
@media (max-width:640px){.nch{min-height:660px}.nch .crowd{height:230px}}
@media (prefers-reduced-motion:reduce){.nch *{animation:none!important;transition:none!important}}
`;

export function NusaCrowdHero({
  isLoggedIn = false,
  data = NUSA_SIGNALS,
  className = "",
}: {
  isLoggedIn?: boolean;
  data?: PatientSignal[];
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const $ = (s: string) => root.querySelector(s) as HTMLElement;
    const frozen =
      !!navigator.webdriver || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const A: typeof animate | null = frozen ? null : animate;
    let seed = frozen ? 11 : (Math.random() * 1e9) | 0;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

    const fx = $(".fx") as HTMLCanvasElement;
    const g = fx.getContext("2d")!;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const beaconEl = $(".beacon");
    const composeEl = $(".compose");
    const ctasEl = $(".ctas");
    const crowd = $(".crowd");
    let W = root.clientWidth;
    let H = root.clientHeight;
    let BY = 377;
    let TOP = 420;
    let BH = 260;
    const size = () => {
      W = root.clientWidth;
      H = root.clientHeight;
      fx.width = W * dpr;
      fx.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const rr = root.getBoundingClientRect();
      const cr = ctasEl.getBoundingClientRect();
      const beaconTop = Math.round(cr.bottom - rr.top + 18);
      beaconEl.style.top = `${beaconTop}px`;
      composeEl.style.top = `${beaconTop + 60}px`;
      BY = beaconTop + 25;
      TOP = crowd.offsetTop;
      BH = crowd.offsetHeight || 260;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(root);

    const AC = getComputedStyle(root).getPropertyValue("--ac").trim() || "224,49,83";
    const COL = `rgb(${AC})`;
    const al = (o: number) => `rgba(${AC},${o})`;

    const P: any[] = [];
    crowd.innerHTML = "";
    const fade = (p: any) =>
      `blur(${Math.max(0, (74 - p.t) * 0.045).toFixed(2)}px) contrast(${(
        0.36 +
        0.3 * p.depth
      ).toFixed(2)}) brightness(${(1 / (0.68 + 0.15 * p.depth)).toFixed(2)})`;

    function place(p: any, anywhere: boolean) {
      p.t = 31 + rnd() * 54;
      p.depth = (p.t - 31) / 54;
      p.w = 142 + (p.t - 31.8) * 2.5;
      p.h = p.w * 1.35;
      p.dir = rnd() < 0.5 ? 1 : -1;
      p.speed = 108 / (12 + rnd() * 26);
      p.x = anywhere ? -4 + rnd() * 108 : p.dir > 0 ? -10 : 110;
      p.v = 1;
      p.state = "walk";
      p.reached = false;
      p.ph = rnd() * 6.283;
      p.f = 1.5 + p.speed * 0.22;
      p.bob = 0;
      p.px = (p.x / 100) * W;
      p.el.className = "pw";
      p.el.style.cssText = `top:${p.t.toFixed(2)}%;width:${p.w.toFixed(
        1
      )}px;height:${p.h.toFixed(1)}px;z-index:${p.t | 0}`;
      p.img.src = PEEPS[(rnd() * PEEPS.length) | 0];
      p.img.style.filter = fade(p);
      p.img.style.transform = `scaleX(${p.dir})`;
    }

    for (let i = 0; i < 40; i++) {
      const el = document.createElement("div");
      el.innerHTML =
        '<div class="pe"><div class="hp"><img alt="" draggable="false" decoding="async"><i class="ok"><svg viewBox="0 0 24 24"><path fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg></i></div></div>';
      crowd.appendChild(el);
      const p = {
        el,
        pe: el.firstChild as HTMLElement,
        hp: el.firstChild!.firstChild as HTMLElement,
        img: el.querySelector("img")!,
      };
      place(p, true);
      P.push(p);
    }

    const head = (p: any) => [p.px, TOP + (BH * p.t) / 100 - p.h / 2 + p.h * 0.3 + p.bob];

    const S: any[] = [0, 1, 2].map(() => {
      const tip = document.createElement("div");
      tip.className = "tip";
      tip.innerHTML = '<div class="cen"><div class="tbox"></div></div>';
      root.appendChild(tip);
      return { tip, box: tip.querySelector(".tbox"), p: null };
    });

    const btile = $(".btile");
    const cbox = $(".cbox");
    const clab = $(".cbox .lab");
    const ctxt = $(".cbox .txt");
    let comp: any = null;

    const pop = (el: HTMLElement, on: boolean) => {
      if (A) {
        A(
          el,
          { scale: on ? [0, 1] : [1, 0], opacity: on ? [0, 1] : [1, 0] },
          on ? { type: "spring", stiffness: 420, damping: 22 } : { duration: 0.2 }
        );
      } else {
        el.style.transform = `scale(${on ? 1 : 0})`;
        el.style.opacity = on ? "1" : "0";
      }
    };

    const flip = (s: any) => {
      const d = s.d;
      const set = () => {
        s.box.className = "tbox reply";
        s.box.innerHTML = `<span class="tg ${d.rc}">${d.rtag}</span>“${d.reply}”`;
      };
      if (A) {
        A(s.box, { rotateX: [0, 90] }, { duration: 0.14, ease: "easeIn" }).then(() => {
          set();
          A(
            s.box,
            { rotateX: [-90, 0] },
            { type: "spring", stiffness: 480, damping: 20 }
          );
        });
      } else {
        set();
      }
    };

    const hop = (p: any) => {
      if (A) {
        A(p.hp, { y: [0, -24, 0], scale: [1, 1.06, 1] }, { duration: 0.6, ease: [0.3, 0, 0.3, 1] });
      }
    };
    const bump = (k: number) => {
      if (A) A(btile, { scale: [1, k, 1] }, { duration: 0.45, ease: [0.3, 0, 0.2, 1] });
    };
    const hit = (c: string) => {
      if (frozen) return;
      const e = $("." + c);
      if (!e) return;
      e.classList.remove("hit");
      void e.offsetWidth;
      e.classList.add("hit");
    };

    let side = 1;
    let di = 0;
    let nextAt = 0.6;

    function pick() {
      const act = S.filter((s) => s.p).map((s) => s.p.px);
      const cx = W / 2;
      const ok = (p: any) => {
        if (p.state !== "walk" || p.reached || p.t < 47) return false;
        const f = p.px + ((p.dir * p.speed) / 100) * W * 2.4;
        return (
          p.px > W * 0.13 &&
          p.px < W * 0.87 &&
          f > W * 0.1 &&
          f < W * 0.9 &&
          Math.abs(p.px - cx) > 120 &&
          act.every((a) => Math.abs(a - p.px) > 380)
        );
      };
      let c = P.filter(ok);
      const pref = c.filter((p) => (p.px - cx) * side > 0);
      if (pref.length) c = pref;
      if (!c.length) return null;
      side = -side;
      return c[(rnd() * c.length) | 0];
    }

    function start(now: number) {
      const s = S.find((s) => !s.p);
      if (!s) {
        nextAt = now + 0.2;
        return;
      }
      const p = pick();
      if (!p) {
        nextAt = now + 0.3;
        return;
      }
      s.p = p;
      s.d = data[di++ % data.length];
      s.t0 = now;
      s.st = 0;
      s.ly = 0;
      nextAt = now + 2.4;
      p.state = "locked";
      p.el.style.zIndex = 200;
      p.img.style.filter = "none";
      p.img.style.transform = `scaleX(${p.dir}) scale(1.07)`;
    }

    const pulsePacket = (x: number, y: number, rot: number, sc: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.scale(sc, sc);
      g.globalAlpha = 1;
      g.setLineDash([]);
      g.shadowColor = al(0.55);
      g.shadowBlur = 16;
      g.fillStyle = "#fff";
      g.strokeStyle = COL;
      g.lineWidth = 2;
      g.lineJoin = "round";
      g.beginPath();
      g.roundRect(-14, -10, 28, 20, 5);
      g.fill();
      g.shadowBlur = 0;
      g.stroke();
      g.beginPath();
      g.moveTo(-8, 0);
      g.lineTo(-3, 0);
      g.lineTo(-1, -4);
      g.lineTo(2, 4);
      g.lineTo(4, 0);
      g.lineTo(8, 0);
      g.stroke();
      g.restore();
    };

    function drawReach(s: any, a: number, now: number, hx: number, hy: number) {
      const p = s.p;
      const P0 = [W / 2, BY];
      const P1 = [(P0[0] + hx) / 2, Math.min(BY, hy) - (26 + Math.abs(hx - P0[0]) * 0.07)];
      const B = (u: number) => {
        const v = 1 - u;
        return [
          v * v * P0[0] + 2 * v * u * P1[0] + u * u * hx,
          v * v * P0[1] + 2 * v * u * P1[1] + u * u * hy,
        ];
      };
      const seg = (u0: number, u1: number, n: number) => {
        g.beginPath();
        for (let i = 0; i <= n; i++) {
          const q = B(u0 + ((u1 - u0) * i) / n);
          i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]);
        }
        g.stroke();
      };

      g.strokeStyle = COL;
      g.lineCap = "round";

      if (a < 3.75) {
        const R = p.w * 0.27;
        const k = Math.min(1, a / 0.5);
        const e = 1 - Math.pow(1 - k, 3);
        g.save();
        g.translate(hx, hy);
        g.rotate(now * 1.2);
        g.globalAlpha = 0.9 * k;
        g.lineWidth = 2;
        g.setLineDash([R * 0.5, R * 0.285]);
        g.beginPath();
        g.arc(0, 0, R * (2.2 - 1.2 * e), 0, 6.2832);
        g.stroke();
        g.restore();
      }
      if (a < 6.2) {
        g.save();
        g.lineWidth = 1.2;
        if (a < 3.75) {
          g.globalAlpha = 0.55;
          g.setLineDash([3, 6]);
          g.lineDashOffset = -now * 24;
          seg(0, Math.min(1, a / 0.6), 28);
        } else {
          g.globalAlpha = 0.35 * Math.min(1, (6.2 - a) / 0.4);
          seg(0, 1, 28);
        }
        g.restore();
      }
      if (a >= 2.9 && a < 3.75) {
        const u = ease((a - 2.9) / 0.85);
        g.save();
        g.shadowColor = al(0.8);
        g.shadowBlur = 14;
        for (let i = 0; i < 14; i++) {
          const u1 = u - (0.46 * i) / 14;
          const u0 = u - (0.46 * (i + 1)) / 14;
          if (u1 <= 0) break;
          const f = 1 - i / 14;
          g.globalAlpha = f * 0.22;
          g.lineWidth = 16 * f;
          seg(Math.max(0, u0), u1, 3);
          g.globalAlpha = f * 0.95;
          g.lineWidth = 6 * f + 1;
          seg(Math.max(0, u0), u1, 3);
        }
        g.restore();
        const q = B(u);
        const q2 = B(Math.min(1, u + 0.02));
        const dx = q2[0] - q[0];
        pulsePacket(
          q[0],
          q[1],
          Math.atan2(q2[1] - q[1], Math.abs(dx) || 1e-6) * (dx >= 0 ? 1 : -1) * 0.6,
          Math.min(1, (a - 2.9) / 0.15)
        );
      }
      if (a >= 3.75 && a < 4.4) {
        const k = (a - 3.75) / 0.65;
        const e = 1 - Math.pow(1 - k, 3);
        g.save();
        g.globalAlpha = 1 - k;
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(hx, hy, p.w * 0.2 + e * p.w * 0.32, 0, 6.2832);
        g.stroke();
        g.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          const an = (i / 10) * 6.2832 + s.t0;
          const r0 = p.w * 0.3 + e * p.w * 0.22;
          const r1 = r0 + 12 * (1 - k);
          g.beginPath();
          g.moveTo(hx + Math.cos(an) * r0, hy + Math.sin(an) * r0);
          g.lineTo(hx + Math.cos(an) * r1, hy + Math.sin(an) * r1);
          g.stroke();
        }
        g.restore();
      }
      if (a >= 5.3 && a < 6) {
        const u = 1 - ease((a - 5.3) / 0.7);
        g.save();
        for (let i = 0; i < 8; i++) {
          const u0 = u + (0.22 * i) / 8;
          const u1 = u + (0.22 * (i + 1)) / 8;
          if (u0 >= 1) break;
          g.globalAlpha = (1 - i / 8) * 0.7;
          g.lineWidth = 3 * (1 - i / 10);
          seg(u0, Math.min(1, u1), 3);
        }
        const q = B(u);
        g.globalAlpha = 1;
        g.shadowColor = al(0.8);
        g.shadowBlur = 12;
        g.fillStyle = COL;
        g.beginPath();
        g.arc(q[0], q[1], 6, 0, 6.2832);
        g.fill();
        g.shadowBlur = 0;
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(q[0], q[1], 2.4, 0, 6.2832);
        g.fill();
        g.restore();
      }
    }

    let mx = 0;
    let tmx = 0;
    const onMove = (e: PointerEvent) => {
      tmx = (e.clientX - root.getBoundingClientRect().left) / W - 0.5;
    };
    addEventListener("pointermove", onMove);

    function tick(now: number, dt: number, draw: boolean) {
      mx += (tmx - mx) * Math.min(1, dt * 4);
      for (const p of P) {
        const tv = p.state === "walk" ? 1 : p.state === "locked" ? 0.45 : 0;
        p.v += (tv - p.v) * Math.min(1, dt * 5);
        p.x += p.dir * p.speed * p.v * dt;
        if ((p.x > 111 || p.x < -11) && p.state === "walk") place(p, false);
        const s = Math.sin(now * Math.PI * p.f + p.ph);
        p.bob = -Math.abs(s) * (1.5 + 2.5 * p.depth) * p.v;
        p.px = (p.x / 100) * W - mx * p.depth * W * 0.02;
        if (draw) {
          p.pe.style.transform = `translate3d(${(p.px - p.w / 2).toFixed(
            1
          )}px,${(-p.h / 2 + p.bob).toFixed(1)}px,0) rotate(${(s * 0.7 * p.v).toFixed(
            2
          )}deg)`;
        }
      }
      if (now >= nextAt) start(now);
      if (draw) g.clearRect(0, 0, W, H);
      for (const s of S) {
        if (!s.p) continue;
        const a = now - s.t0;
        const p = s.p;
        const d = s.d;
        if (s.st < 1 && a >= 0.9) {
          s.st = 1;
          s.box.className = "tbox";
          s.box.innerHTML = `<span class="tg ${d.tc}">${d.tag}</span>${d.signal}`;
          pop(s.box, true);
        }
        if (s.st < 2 && a >= 1.8) {
          s.st = 2;
          comp = { d, t0: now, n: -1 };
          clab.textContent = d.lab;
          ctxt.textContent = "";
          pop(cbox, true);
        }
        if (s.st < 3 && a >= 2.9) {
          s.st = 3;
          if (comp && comp.d === d) {
            pop(cbox, false);
            comp = null;
          }
          bump(1.16);
          hit("p1");
        }
        if (s.st < 4 && a >= 3.75) {
          s.st = 4;
          p.state = "read";
          p.reached = true;
          p.img.style.filter = `drop-shadow(0 0 14px ${al(0.6)})`;
          hop(p);
        }
        if (s.st < 5 && a >= 4.45) {
          s.st = 5;
          flip(s);
          hit("p2");
        }
        if (s.st < 6 && a >= 6) {
          s.st = 6;
          bump(1.1);
          p.el.classList.add("done");
        }
        if (s.st < 7 && a >= 6.7) {
          s.st = 7;
          pop(s.box, false);
          p.state = "walk";
          p.el.style.zIndex = p.t | 0;
          p.img.style.transform = `scaleX(${p.dir})`;
          p.img.style.filter = `drop-shadow(0 0 8px ${al(0.45)})`;
        }
        if (a >= 7.1) {
          s.p = null;
          continue;
        }
        if (draw) {
          const [hx, hy] = head(p);
          s.hx = hx;
          s.ty = hy - p.h * 0.21 - 14;
          let lift = 0;
          for (const o of S) {
            if (
              o !== s &&
              o.p &&
              o.t0 < s.t0 &&
              Math.abs(o.hx - hx) < 350 &&
              Math.abs(o.ty - s.ty) < 46
            ) {
              lift = -46;
            }
          }
          s.ly += (lift - s.ly) * Math.min(1, dt * 8);
          s.tip.style.transform = `translate(${hx.toFixed(1)}px,${(
            s.ty + s.ly
          ).toFixed(1)}px)`;
          drawReach(s, a, now, hx, hy);
        }
      }
      if (comp) {
        const L = comp.d.line;
        const n = Math.ceil(Math.min(1, (now - comp.t0) / 0.8) * L.length);
        if (n !== comp.n) {
          comp.n = n;
          ctxt.textContent = L.slice(0, n);
        }
      }
    }

    let raf = 0;
    if (frozen) {
      let i = 0;
      for (; i < 1500; i++) {
        tick(i / 60, 1 / 60, false);
        if (
          i > 420 &&
          S.filter((s) => s.p).length > 1 &&
          S.some((s) => s.p && i / 60 - s.t0 > 3.32 && i / 60 - s.t0 < 3.4)
        ) {
          break;
        }
      }
      tick(i / 60, 0, true);
      $(".p1")?.classList.add("lit");
    } else {
      animate(
        root.querySelectorAll("h1 .w"),
        { opacity: [0, 1], y: [28, 0], filter: ["blur(10px)", "blur(0px)"] },
        { duration: 0.9, ease: [0.2, 0.7, 0.2, 1], delay: stagger(0.08) }
      );
      animate(
        root.querySelectorAll(".kick,.lead,.ctas"),
        { opacity: [0, 1], y: [16, 0] },
        { duration: 0.8, ease: [0.2, 0.7, 0.2, 1], delay: stagger(0.1, { startDelay: 0.25 }) }
      );
      animate(btile, { scale: [0, 1] }, { type: "spring", stiffness: 300, damping: 16, delay: 0.6 });
      animate(crowd, { opacity: [0, 1] }, { duration: 0.9 });
      let last = performance.now();
      let now = 0;
      const loop = (ms: number) => {
        const dt = Math.min(0.25, Math.max(0, (ms - last) / 1000));
        last = ms;
        now += dt;
        tick(now, dt, true);
        raf = requestAnimationFrame(loop);
      };
      loop(last);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("pointermove", onMove);
      S.forEach((s) => s.tip.remove());
      crowd.innerHTML = "";
    };
  }, [data]);

  return (
    <section id="hero" ref={ref} className={`nch ${className}`}>
      <style>{CSS}</style>
      <div className="bg" aria-hidden="true">
        <i className="b1" />
        <i className="b2" />
        <i className="b3" />
        <i className="b4" />
        <div className="dome" />
        <div className="hgrid" />
        <div className="giant">NUSA SEHATI</div>
        <svg className="grain">
          <filter id="nch-n">
            <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves={2} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#nch-n)" />
        </svg>
      </div>

      <div className="hero">
        <h1>
          <span className="ph p1">
            <span className="w">Pasien</span> <span className="w">melapor,</span>
          </span>{" "}
          <span className="ph p2">
            <em>
              <span className="w">Nakes</span> <span className="w">&amp;</span>{" "}
              <span className="w">AI</span> <span className="w">menjawab.</span>
            </em>
          </span>
        </h1>
        <p className="lead">
          Layanan terpadu Dinas Kesehatan Kab. Madiun untuk{" "}
          <strong>Cek Kesehatan Gratis (CKG)</strong>, skrining TBC mandiri &amp; X-Ray{" "}
          <strong>CNN DenseNet121 × MedGemma 2</strong>, hingga pemetaan Peta GIS.
        </p>
        <div className="ctas">
          <a href="#cek-tbc" className="btn pri liquid-btn-primary">
            <Stethoscope className="w-4 h-4" />
            <span>Cek Mandiri TBC</span>
            <ArrowRight className="w-4 h-4" />
          </a>
          <a href="#jadwal" className="btn liquid-btn">
            <Calendar className="w-4 h-4 text-[#e03153]" />
            <span>Jadwal CKG Gratis</span>
          </a>
          <Link href={isLoggedIn ? "/dashboard" : "/login"} className="btn liquid-btn">
            <LogIn className="w-4 h-4 text-[#e03153]" />
            <span>{isLoggedIn ? "Panel Petugas" : "Login Petugas"}</span>
          </Link>
        </div>
      </div>

      <div className="crowd" aria-hidden="true" />
      <canvas className="fx" aria-hidden="true" />
      <div className="beacon" aria-hidden="true">
        <div className="btile">
          <HeartPulse className="w-7 h-7" />
        </div>
      </div>
      <div className="compose" aria-hidden="true">
        <div className="cen">
          <div className="cbox">
            <span className="lab" />
            <span className="txt" />
            <i className="caret" />
          </div>
        </div>
      </div>
    </section>
  );
}

export default NusaCrowdHero;
