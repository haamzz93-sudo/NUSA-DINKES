"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Player, type PlayerRef } from "@remotion/player";
import {
  Activity,
  ArrowRight,
  Bot,
  IdCard,
  Pause,
  Play,
  ShieldCheck,
} from "lucide-react";
import {
  CkgRemotionComposition,
  FRAMES_PER_STEP,
  TOTAL_FRAMES,
} from "./CkgRemotionHud";

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    THREE: any;
  }
}

export type AlurStepItem = {
  step: string;
  title: string;
  desc: string;
};

// 4-Step Alur Layanan Cek Kesehatan Gratis (CKG) — Bahasa Ramah Masyarakat
const CKG_STEPS: AlurStepItem[] = [
  {
    step: "01",
    title: "Bawa e-KTP Asli",
    desc: "Datang ke Puskesmas atau Posyandu membawa e-KTP. Petugas cukup memindai KTP Anda 2 detik tanpa perlu mengisi formulir panjang.",
  },
  {
    step: "02",
    title: "Tanya Jawab Keluhan",
    desc: "Petugas kesehatan menanyakan keluhan ringan dan riwayat kesehatan Anda dengan singkat, ramah, dan sesuai usia.",
  },
  {
    step: "03",
    title: "Cek Tensi, Gula & Berat",
    desc: "Pemeriksaan tekanan darah, gula darah, serta tinggi & berat badan secara gratis untuk mengetahui kondisi kesehatan Anda.",
  },
  {
    step: "04",
    title: "Hasil Tercatat Resmi",
    desc: "Hasil pemeriksaan langsung tersimpan rapi di buku kesehatan digital SATUSEHAT dan membantu Puskesmas menjaga kesehatan warga.",
  },
];

const STEP_BADGES = [
  {
    tag: "Meja 1 • Loket Pendaftaran",
    code: "A-012",
    status: "Cukup Bawa e-KTP • Pendaftaran 2 Detik",
    cta: "Lihat Jadwal CKG",
    href: "#jadwal",
  },
  {
    tag: "Meja 2 • Konsultasi Awal",
    code: "CKG",
    status: "Tanya Jawab Keluhan & Riwayat Kesehatan",
    cta: "Lihat Jadwal CKG",
    href: "#jadwal",
  },
  {
    tag: "Meja 3 • Cek Kesehatan",
    code: "GRATIS",
    status: "Tensi, Gula Darah & Berat Badan • Kuota 500/Hari",
    cta: "Lihat Jadwal CKG",
    href: "#jadwal",
  },
  {
    tag: "Meja 4 • Selesai & Tercatat",
    code: "AMAN",
    status: "Hasil Masuk SATUSEHAT & Peta Kesehatan Daerah",
    cta: "Lihat Peta Kesehatan",
    href: "#peta",
  },
];

const STEP_ICONS = [IdCard, Bot, Activity, ShieldCheck];

export function Puskesmas3DFlow({ steps }: { steps?: AlurStepItem[] }) {
  void steps;
  const activeSteps = CKG_STEPS;
  const [active, setActive] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [mounted, setMounted] = useState(false);
  const activeRef = useRef(0);
  activeRef.current = active;
  const mountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<PlayerRef>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync Three.js 3D waypoints & timeline bar directly with Remotion Player frame
  useEffect(() => {
    if (!mounted) return;
    const player = playerRef.current;
    if (!player) return;
    const onFrame = (e: { detail: { frame: number } }) => {
      const f = e.detail.frame;
      const stepIdx = Math.min(activeSteps.length - 1, Math.floor(f / FRAMES_PER_STEP));
      const localPct = ((f % FRAMES_PER_STEP) / FRAMES_PER_STEP) * 100;
      setProgress(localPct);
      if (stepIdx !== activeRef.current) {
        setActive(stepIdx);
      }
    };
    player.addEventListener("frameupdate", onFrame);
    return () => {
      player.removeEventListener("frameupdate", onFrame);
    };
  }, [mounted, activeSteps.length]);

  const handleTogglePlay = () => {
    const player = playerRef.current;
    if (isPlaying) {
      player?.pause();
      setIsPlaying(false);
    } else {
      player?.play();
      setIsPlaying(true);
    }
  };

  const handleSelectStep = (idx: number) => {
    setActive(idx);
    setProgress(0);
    playerRef.current?.seekTo(idx * FRAMES_PER_STEP);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let rafId = 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let renderer: any = null;
    let onResize: (() => void) | null = null;
    let onMove: ((e: PointerEvent) => void) | null = null;

    const init = () => {
      if (!container || !window.THREE) return;
      const THREE = window.THREE;
      container.innerHTML = "";

      const w = container.clientWidth || 800;
      const h = container.clientHeight || 520;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xeae8e4);
      scene.fog = new THREE.Fog(0xeae8e4, 16, 36);

      const camera = new THREE.PerspectiveCamera(36, w / Math.max(1, h), 0.1, 60);
      camera.position.set(-2.8, 5.2, 7.2);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(renderer.domElement);

      // Balanced Studio Lighting
      scene.add(new THREE.AmbientLight(0xffffff, 0.36));
      const hemi = new THREE.HemisphereLight(0xfffdf9, 0x9aa3ab, 0.34);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff5ec, 0.78);
      keyLight.position.set(8, 15, 11);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 36;
      keyLight.shadow.camera.left = -12;
      keyLight.shadow.camera.right = 18;
      keyLight.shadow.camera.top = 10;
      keyLight.shadow.camera.bottom = -10;
      keyLight.shadow.bias = -0.0005;
      scene.add(keyLight);

      const clay = (hex: number, shininess = 18) =>
        new THREE.MeshPhongMaterial({ color: hex, shininess, specular: 0x1a1a1a });

      const matFloor = clay(0xdcdad5, 6);
      const matTile = clay(0xece9e4, 10);
      const matWall = clay(0xf8f6f2, 12);
      const matCrimson = clay(0xe03153, 30);
      const matOak = clay(0xc9a888, 16);
      const matSlate = clay(0x3f474d, 20);
      const matSkin = clay(0xebb58e, 12);
      const matHair = clay(0x1c1e22, 10);
      const matNurse = clay(0x52677a, 18);
      const matPatient = clay(0x6d7980, 14);
      const matJacket = clay(0xe03153, 22);
      const matLeaf = clay(0x3f6e4e, 14);
      const matPot = clay(0xc8cbd0, 10);
      const matScreenDark = new THREE.MeshBasicMaterial({ color: 0x171717 });

      const loader = new THREE.TextureLoader();
      const texNusaLogo = loader.load("/nusa-logo.png");

      // Crisp 512x288 NUSA Sehati CKG Results + Peta GIS + SATUSEHAT FHIR Monitor Texture
      const makeCkgGisTex = () => {
        const cv = document.createElement("canvas");
        cv.width = 512;
        cv.height = 288;
        const ctx = cv.getContext("2d")!;

        // Clean card background
        ctx.fillStyle = "#f5f6f7";
        ctx.fillRect(0, 0, 512, 288);

        // Top dark slate header bar (Medical Express 1)
        ctx.fillStyle = "#171717";
        ctx.fillRect(0, 0, 512, 42);
        ctx.fillStyle = "#e03153";
        ctx.beginPath();
        ctx.roundRect(14, 11, 20, 20, 5);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 15px Poppins, sans-serif";
        ctx.fillText("NUSA Sehati • Hasil CKG & Peta GIS", 42, 26);
        ctx.fillStyle = "#10b981";
        ctx.beginPath();
        ctx.roundRect(388, 10, 110, 22, 11);
        ctx.fill();
        ctx.fillStyle = "#062b1f";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText("FHIR SYNCED", 404, 25);

        // Left Panel: Peta GIS Kab. Madiun
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.roundRect(14, 54, 240, 220, 12);
        ctx.fill();
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#171717";
        ctx.font = "bold 12px sans-serif";
        ctx.fillText("Peta GIS Kab. Madiun (15 Kec.)", 26, 76);

        // Stylized polygon map clusters
        const polys: Array<[number[][], string]> = [
          [[[45, 110], [105, 96], [120, 145], [60, 155]], "#e03153"],
          [[[108, 96], [178, 104], [170, 152], [122, 145]], "#7a868c"],
          [[[180, 106], [232, 125], [220, 178], [172, 154]], "#94a3b8"],
          [[[62, 158], [125, 148], [136, 208], [76, 215]], "#d97706"],
          [[[128, 150], [175, 156], [192, 222], [138, 212]], "#64748b"],
        ];
        polys.forEach(([pts, col]) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.stroke();
        });
        // Legend strip
        ctx.fillStyle = "#4a5258";
        ctx.font = "bold 10px sans-serif";
        ctx.fillText("● Jiwan: 9.856 CKG  ● 15 Kec. Aktif", 26, 256);

        // Right Panel: Hasil CKG Pasien + SATUSEHAT
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.roundRect(266, 54, 232, 220, 12);
        ctx.fill();
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#e03153";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText("HASIL CKG PASIEN", 280, 76);
        ctx.fillStyle = "#171717";
        ctx.font = "bold 15px sans-serif";
        ctx.fillText("Budi Santoso • Kec. Jiwan", 280, 98);

        const metrics = [
          ["Tekanan Darah", "120/80 mmHg", "#171717"],
          ["Gula Darah (GDP)", "96 mg/dL", "#171717"],
          ["Indeks Massa (IMT)", "22.1 • Normal", "#10b981"],
          ["Status SATUSEHAT", "Terkirim (FHIR)", "#e03153"],
        ];
        metrics.forEach(([k, v, c], idx) => {
          const y = 114 + idx * 36;
          ctx.fillStyle = "#f1f5f9";
          ctx.beginPath();
          ctx.roundRect(278, y, 208, 28, 7);
          ctx.fill();
          ctx.fillStyle = "#64748b";
          ctx.font = "600 10px sans-serif";
          ctx.fillText(k, 286, y + 18);
          ctx.fillStyle = c;
          ctx.font = "bold 11px monospace";
          ctx.fillText(v, 392, y + 18);
        });

        return new THREE.CanvasTexture(cv);
      };
      const texCkgGis = makeCkgGisTex();

      const makeWallSign = (subtitle: string) => {
        const cv = document.createElement("canvas");
        cv.width = 512;
        cv.height = 112;
        const ctx = cv.getContext("2d")!;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, 512, 112);
        ctx.fillStyle = "#e03153";
        ctx.fillRect(0, 0, 12, 112);
        ctx.fillStyle = "#171717";
        ctx.font = "bold 34px Poppins, sans-serif";
        ctx.fillText("NUSA SEHATI", 30, 50);
        ctx.fillStyle = "#7a868c";
        ctx.font = "600 20px Poppins, sans-serif";
        ctx.fillText(subtitle, 30, 86);
        return new THREE.CanvasTexture(cv);
      };

      const makeScreenTex = (kind: "queue" | "medgemma" | "vitals") => {
        const cv = document.createElement("canvas");
        cv.width = 256;
        cv.height = 160;
        const ctx = cv.getContext("2d")!;
        ctx.fillStyle = "#141619";
        ctx.fillRect(0, 0, 256, 160);
        if (kind === "queue") {
          ctx.fillStyle = "#e03153";
          ctx.fillRect(16, 18, 124, 24);
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 13px sans-serif";
          ctx.fillText("LOKET e-KTP", 24, 35);
          ctx.font = "bold 36px sans-serif";
          ctx.fillText("A-012", 18, 96);
          ctx.fillStyle = "#7a868c";
          ctx.font = "600 14px sans-serif";
          ctx.fillText("Scan 2 Detik • CKG", 18, 132);
        } else if (kind === "medgemma") {
          ctx.fillStyle = "#e03153";
          ctx.fillRect(16, 16, 150, 24);
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 12px sans-serif";
          ctx.fillText("TRIASE KESEHATAN AUDIO", 24, 33);
          // Audio waveform bars
          const heights = [22, 42, 64, 38, 56, 72, 44, 28, 50, 34];
          heights.forEach((bh, i) => {
            ctx.fillStyle = i % 2 === 0 ? "#e03153" : "#e7e9eb";
            ctx.fillRect(22 + i * 21, 95 - bh / 2, 11, bh);
          });
          ctx.fillStyle = "#9ca3af";
          ctx.font = "600 12px sans-serif";
          ctx.fillText("Wawancara Smart-Triage", 22, 144);
        } else {
          ctx.fillStyle = "#10b981";
          ctx.fillRect(16, 16, 136, 22);
          ctx.fillStyle = "#111827";
          ctx.font = "bold 12px sans-serif";
          ctx.fillText("VITAL CKG • ICD-10", 22, 31);
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 24px monospace";
          ctx.fillText("120/80 mmHg", 18, 76);
          ctx.fillStyle = "#e03153";
          ctx.font = "bold 18px monospace";
          ctx.fillText("GDP: 96 mg/dL", 18, 112);
          ctx.fillStyle = "#9ca3af";
          ctx.font = "600 12px sans-serif";
          ctx.fillText("IMT Normal • Tervalidasi", 18, 142);
        }
        return new THREE.CanvasTexture(cv);
      };

      const addBox = (
        bw: number,
        bh: number,
        bd: number,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mat: any,
        x: number,
        y: number,
        z: number,
        ry = 0,
      ) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
        m.position.set(x, y, z);
        m.rotation.y = ry;
        m.castShadow = true;
        m.receiveShadow = true;
        scene.add(m);
        return m;
      };

      const addPlant = (x: number, z: number) => {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.34, 16), matPot);
        pot.position.set(x, 0.17, z);
        pot.castShadow = true;
        scene.add(pot);
        [
          [0, 0.45, 0, 0.24],
          [0.12, 0.38, 0.08, 0.17],
          [-0.12, 0.4, -0.06, 0.18],
        ].forEach(([fx, fy, fz, fr]) => {
          const lf = new THREE.Mesh(new THREE.SphereGeometry(fr, 14, 12), matLeaf);
          lf.position.set(x + fx, fy, z + fz);
          lf.castShadow = true;
          scene.add(lf);
        });
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const buildCharacter = (shirtMat: any, seated = false, hasBun = false, isNakes = false) => {
        const root = new THREE.Group();
        const bodyMat = isNakes ? matWall : shirtMat;

        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.46, 16), bodyMat);
        torso.position.y = seated ? 0.56 : 0.72;
        torso.castShadow = true;
        root.add(torso);

        if (isNakes) {
          const collar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.02), matNurse);
          collar.position.set(0, seated ? 0.72 : 0.88, 0.168);
          root.add(collar);

          const steth = new THREE.Mesh(
            new THREE.TorusGeometry(0.175, 0.013, 8, 22, Math.PI * 1.25),
            matSlate,
          );
          steth.rotation.x = Math.PI * 0.46;
          steth.rotation.z = -Math.PI * 0.12;
          steth.position.set(0, seated ? 0.77 : 0.93, 0.02);
          root.add(steth);

          const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.065, 0.012), matCrimson);
          crossV.position.set(0.075, seated ? 0.63 : 0.79, 0.192);
          const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.022, 0.012), matCrimson);
          crossH.position.set(0.075, seated ? 0.63 : 0.79, 0.196);
          root.add(crossV, crossH);
        }

        const headGroup = new THREE.Group();
        headGroup.position.y = seated ? 0.93 : 1.09;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 16), matSkin);
        head.castShadow = true;
        const hair = new THREE.Mesh(
          new THREE.SphereGeometry(0.162, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
          matHair,
        );
        hair.rotation.x = -0.52;
        hair.position.set(0, 0.025, -0.02);
        headGroup.add(head, hair);

        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x171717 });
        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 10), eyeMat);
        eyeL.position.set(-0.052, 0.01, 0.145);
        const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 10), eyeMat);
        eyeR.position.set(0.052, 0.01, 0.145);

        const cheekMat = new THREE.MeshBasicMaterial({ color: 0xf4a4a4 });
        const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), cheekMat);
        cheekL.position.set(-0.085, -0.025, 0.125);
        const cheekR = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), cheekMat);
        cheekR.position.set(0.085, -0.025, 0.125);

        const smile = new THREE.Mesh(
          new THREE.TorusGeometry(0.032, 0.008, 6, 12, Math.PI),
          new THREE.MeshBasicMaterial({ color: 0x8c4a3c }),
        );
        smile.rotation.z = Math.PI;
        smile.position.set(0, -0.045, 0.146);
        headGroup.add(eyeL, eyeR, cheekL, cheekR, smile);

        if (hasBun) {
          const bun = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), matHair);
          bun.position.set(0, 0.06, -0.16);
          headGroup.add(bun);
        }
        root.add(headGroup);

        const armL = new THREE.Group();
        armL.position.set(-0.22, seated ? 0.74 : 0.9, 0);
        const armLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.36, 10), bodyMat);
        armLMesh.position.y = -0.16;
        armLMesh.castShadow = true;
        const handL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), matSkin);
        handL.position.y = -0.35;
        armL.add(armLMesh, handL);

        const armR = new THREE.Group();
        armR.position.set(0.22, seated ? 0.74 : 0.9, 0);
        const armRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.36, 10), bodyMat);
        armRMesh.position.y = -0.16;
        armRMesh.castShadow = true;
        const handR = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), matSkin);
        handR.position.y = -0.35;
        armR.add(armRMesh, handR);

        const legL = new THREE.Group();
        legL.position.set(-0.085, seated ? 0.36 : 0.48, 0);
        const legLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.42, 10), matSlate);
        legLMesh.position.y = -0.21;
        legLMesh.castShadow = true;
        const shoeL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), matWall);
        shoeL.position.set(0, -0.43, 0.03);
        legL.add(legLMesh, shoeL);

        const legR = new THREE.Group();
        legR.position.set(0.085, seated ? 0.36 : 0.48, 0);
        const legRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.42, 10), matSlate);
        legRMesh.position.y = -0.21;
        legRMesh.castShadow = true;
        const shoeR = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), matWall);
        shoeR.position.set(0, -0.43, 0.03);
        legR.add(legRMesh, shoeR);

        if (seated) {
          legL.rotation.x = -Math.PI * 0.44;
          legR.rotation.x = -Math.PI * 0.44;
          armL.rotation.x = -0.45;
          armR.rotation.x = -0.45;
        }

        root.add(armL, armR, legL, legR);
        scene.add(root);
        return { root, armL, armR, legL, legR };
      };

      const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), matFloor);
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.02;
      ground.receiveShadow = true;
      scene.add(ground);

      addBox(22, 0.12, 8.5, matTile, 5.2, 0.06, -0.2);

      const pathPts = [
        new THREE.Vector3(-2.6, 0.145, 2.4),
        new THREE.Vector3(-0.8, 0.145, 0.35),
        new THREE.Vector3(3.2, 0.145, 0.55),
        new THREE.Vector3(7.2, 0.145, 0.55),
        new THREE.Vector3(11.2, 0.145, 0.45),
      ];
      const curve = new THREE.CatmullRomCurve3(pathPts);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 90, 0.045, 8, false), matCrimson));

      // Continuous Back Wall & Left Wall (Zero Z-fighting)
      addBox(16.6, 2.0, 0.14, matWall, 5.05, 1.05, -2.5);
      addBox(16.6, 0.1, 0.16, matCrimson, 5.05, 2.1, -2.5);
      addBox(0.14, 2.0, 3.9, matWall, -3.18, 1.05, -0.48);
      addBox(0.16, 0.1, 3.9, matCrimson, -3.18, 2.1, -0.48);

      // --- MEJA 01: Scan e-KTP OCR (2 Detik) ---
      addBox(2.9, 0.78, 0.72, matWall, -0.8, 0.48, -0.9);
      addBox(2.96, 0.08, 0.78, matOak, -0.8, 0.89, -0.9);
      addBox(0.46, 0.32, 0.04, matScreenDark, -1.5, 1.12, -0.85);
      addBox(0.46, 0.32, 0.04, matScreenDark, -0.1, 1.12, -0.85);
      addBox(0.24, 0.04, 0.18, matCrimson, -0.8, 0.94, -0.65);

      const wallLogo1 = new THREE.Mesh(
        new THREE.PlaneGeometry(0.52, 0.52),
        new THREE.MeshBasicMaterial({ map: texNusaLogo, transparent: true }),
      );
      wallLogo1.position.set(-2.35, 1.5, -2.41);
      scene.add(wallLogo1);

      const wallSign1 = new THREE.Mesh(
        new THREE.PlaneGeometry(1.75, 0.38),
        new THREE.MeshBasicMaterial({ map: makeWallSign("LOKET e-KTP OCR • CKG") }),
      );
      wallSign1.position.set(-1.15, 1.52, -2.41);
      scene.add(wallSign1);

      const qBoard = addBox(1.1, 0.65, 0.06, new THREE.MeshBasicMaterial({ map: makeScreenTex("queue") }), 0.7, 1.45, -2.4);
      qBoard.castShadow = false;

      addBox(1.9, 0.08, 0.46, matOak, -1.3, 0.42, 2.0);
      addBox(1.9, 0.36, 0.08, matCrimson, -1.3, 0.62, 2.2);
      const sit1 = buildCharacter(matPatient, true);
      sit1.root.position.set(-1.7, 0.12, 1.98);
      sit1.root.rotation.y = Math.PI;
      const sit2 = buildCharacter(matNurse, true, true);
      sit2.root.position.set(-0.9, 0.12, 1.98);
      sit2.root.rotation.y = Math.PI;

      const staff1 = buildCharacter(matNurse, false, true, true);
      staff1.root.position.set(-1.5, 0.12, -1.5);
      const staff2 = buildCharacter(matNurse, false, false, true);
      staff2.root.position.set(-0.1, 0.12, -1.5);
      addPlant(-2.6, -1.9);

      // --- MEJA 02: Wawancara Smart-Triage MedGemma 2 + Audio Avatar ---
      const wallSign2 = new THREE.Mesh(
        new THREE.PlaneGeometry(2.0, 0.42),
        new THREE.MeshBasicMaterial({ map: makeWallSign("TRIASE KLINIS • AUDIO") }),
      );
      wallSign2.position.set(3.2, 1.55, -2.41);
      scene.add(wallSign2);

      addBox(2.2, 0.75, 0.72, matWall, 3.2, 0.48, -1.05);
      addBox(2.26, 0.08, 0.78, matOak, 3.2, 0.88, -1.05);
      const medgemmaScreen = addBox(
        1.15,
        0.68,
        0.05,
        new THREE.MeshBasicMaterial({ map: makeScreenTex("medgemma") }),
        3.2,
        1.28,
        -1.08,
      );
      medgemmaScreen.castShadow = false;

      // Floating Audio Avatar Orb pulsing over Station 02
      const audioOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 18, 18),
        matCrimson,
      );
      audioOrb.position.set(4.15, 1.35, -0.85);
      scene.add(audioOrb);

      const triageNurse = buildCharacter(matWall, false, true, true);
      triageNurse.root.position.set(2.35, 0.12, -1.55);
      addPlant(1.6, -1.9);

      // --- MEJA 03: Validasi Vital CKG (Tensi, Gula Darah, IMT) & ICD-10 ---
      const wallLogo3 = new THREE.Mesh(
        new THREE.PlaneGeometry(0.45, 0.45),
        new THREE.MeshBasicMaterial({ map: texNusaLogo, transparent: true }),
      );
      wallLogo3.position.set(5.7, 1.55, -2.41);
      scene.add(wallLogo3);

      const wallSign3 = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 0.4),
        new THREE.MeshBasicMaterial({ map: makeWallSign("VALIDASI VITAL CKG • ICD-10") }),
      );
      wallSign3.position.set(7.1, 1.55, -2.41);
      scene.add(wallSign3);

      // Examination Bed + Vital Signs Monitor
      addBox(1.9, 0.48, 0.9, matWall, 7.2, 0.34, -1.15);
      addBox(0.36, 0.1, 0.65, matOak, 6.5, 0.62, -1.15);
      addBox(1.1, 0.08, 0.88, matCrimson, 7.55, 0.6, -1.15);
      addBox(0.5, 0.98, 0.42, matSlate, 8.5, 0.58, -1.35);
      const vitalScreen = addBox(
        0.65,
        0.42,
        0.05,
        new THREE.MeshBasicMaterial({ map: makeScreenTex("vitals") }),
        8.5,
        1.25,
        -1.32,
      );
      vitalScreen.castShadow = false;

      const ckgDoctor = buildCharacter(matWall, false, false, true);
      ckgDoctor.root.position.set(6.2, 0.12, -0.5);
      ckgDoctor.root.rotation.y = 0.7;
      addPlant(9.0, -1.9);

      // --- MEJA 04: Hub Sync SATUSEHAT FHIR & Peta GIS ---
      const wallLogo4 = new THREE.Mesh(
        new THREE.PlaneGeometry(0.48, 0.48),
        new THREE.MeshBasicMaterial({ map: texNusaLogo, transparent: true }),
      );
      wallLogo4.position.set(9.75, 1.55, -2.41);
      scene.add(wallLogo4);
      const wallSign4 = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 0.4),
        new THREE.MeshBasicMaterial({ map: makeWallSign("SATUSEHAT FHIR • PETA GIS") }),
      );
      wallSign4.position.set(11.15, 1.58, -2.41);
      scene.add(wallSign4);

      addBox(2.2, 0.75, 0.75, matWall, 11.2, 0.48, -1.1);
      addBox(2.24, 0.08, 0.78, matOak, 11.2, 0.88, -1.1);
      const gisScreen = addBox(
        1.55,
        0.88,
        0.05,
        new THREE.MeshBasicMaterial({ map: texCkgGis }),
        11.2,
        1.36,
        -1.15,
      );
      gisScreen.castShadow = false;

      const gisRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.032, 12, 48),
        matCrimson,
      );
      gisRing.rotation.x = Math.PI / 2;
      gisRing.position.set(11.2, 0.155, 0.5);
      scene.add(gisRing);

      const officer = buildCharacter(matNurse, false, true, true);
      officer.root.position.set(11.2, 0.12, -1.7);
      addPlant(12.6, -1.9);

      // Walking Patient along the CKG path
      const walker = buildCharacter(matJacket, false);
      const stationT = [0.22, 0.49, 0.74, 0.98];
      let currentT = stationT[0];

      const camTargets = [
        { cam: new THREE.Vector3(-3.0, 4.9, 6.6), look: new THREE.Vector3(-1.8, 0.75, -0.3) },
        { cam: new THREE.Vector3(1.1, 4.9, 6.6), look: new THREE.Vector3(2.2, 0.75, -0.3) },
        { cam: new THREE.Vector3(5.1, 4.9, 6.6), look: new THREE.Vector3(6.2, 0.8, -0.4) },
        { cam: new THREE.Vector3(9.0, 5.0, 6.6), look: new THREE.Vector3(10.2, 0.8, -0.3) },
      ];
      const currentLook = camTargets[0].look.clone();

      let mx = 0;
      let my = 0;
      onMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        mx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 0.55;
        my = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 0.35;
      };
      container.addEventListener("pointermove", onMove);

      onResize = () => {
        if (!renderer || !container) return;
        const nw = container.clientWidth || 800;
        const nh = container.clientHeight || 520;
        camera.aspect = nw / Math.max(1, nh);
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      };
      window.addEventListener("resize", onResize);

      let isVisible = true;
      const io = new IntersectionObserver(([entry]) => {
        isVisible = entry.isIntersecting;
      });
      io.observe(container);

      let t = 0;
      const animate = () => {
        rafId = requestAnimationFrame(animate);
        if (!isVisible || document.visibilityState !== "visible") return;
        t += 0.016;

        const targetT = stationT[activeRef.current] ?? 0.22;
        const diff = targetT - currentT;
        const isWalking = Math.abs(diff) > 0.0025;
        currentT += diff * 0.042;

        const pos = curve.getPointAt(Math.max(0.01, Math.min(0.99, currentT)));
        const lookAhead = curve.getPointAt(
          Math.max(0.01, Math.min(0.99, currentT + (diff >= 0 ? 0.01 : -0.01))),
        );
        walker.root.position.set(pos.x, 0.12, pos.z);

        if (isWalking) {
          const angle = Math.atan2(lookAhead.x - pos.x, lookAhead.z - pos.z);
          walker.root.rotation.y = angle;
          const swing = Math.sin(t * 10.5) * 0.55;
          walker.legL.rotation.x = swing;
          walker.legR.rotation.x = -swing;
          walker.armL.rotation.x = -swing * 0.7;
          walker.armR.rotation.x = swing * 0.7;
          walker.root.position.y = 0.12 + Math.abs(Math.sin(t * 10.5)) * 0.04;
        } else {
          walker.root.rotation.y += (Math.PI - walker.root.rotation.y) * 0.08;
          walker.legL.rotation.x *= 0.85;
          walker.legR.rotation.x *= 0.85;
          walker.armL.rotation.x *= 0.85;
          walker.armR.rotation.x *= 0.85;
        }

        staff1.armR.rotation.x = -0.3 + Math.sin(t * 2.5) * 0.08;
        ckgDoctor.armR.rotation.x = -0.35 + Math.sin(t * 2.2) * 0.09;
        audioOrb.position.y = 1.35 + Math.sin(t * 3.0) * 0.09;
        const orbS = 1 + Math.sin(t * 4.0) * 0.12;
        audioOrb.scale.set(orbS, orbS, orbS);

        const rs = 1 + Math.sin(t * 2.4) * 0.15;
        gisRing.scale.set(rs, rs, 1);

        const wp = camTargets[activeRef.current] || camTargets[0];
        const desiredCam = wp.cam.clone().add(new THREE.Vector3(mx, -my, 0));
        camera.position.lerp(desiredCam, 0.06);
        currentLook.lerp(wp.look, 0.07);
        camera.lookAt(currentLook);

        renderer.render(scene, camera);
      };

      animate();
    };

    const existing = document.querySelector(
      'script[data-three-r89="true"]',
    ) as HTMLScriptElement | null;

    if (window.THREE) {
      init();
    } else if (existing) {
      existing.addEventListener("load", init, { once: true });
    } else {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/89/three.min.js";
      script.setAttribute("data-three-r89", "true");
      script.onload = init;
      document.head.appendChild(script);
    }

    return () => {
      cancelAnimationFrame(rafId);
      if (onResize) window.removeEventListener("resize", onResize);
      if (onMove && container) container.removeEventListener("pointermove", onMove);
      if (renderer) renderer.dispose();
    };
  }, []);

  const current = activeSteps[active] || activeSteps[0];
  const badge = STEP_BADGES[active] || STEP_BADGES[0];
  const ActiveIcon = STEP_ICONS[active] || IdCard;

  return (
    <section id="alur" className="scroll-mt-24 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#e03153]">
            Panduan Masyarakat • Layanan Gratis Puskesmas
          </span>
          <h2 className="text-2xl font-bold text-[#171717] dark:text-white mt-0.5">
            Alur Cek Kesehatan Gratis (CKG) di Puskesmas
          </h2>
        </div>

        <button
          type="button"
          onClick={handleTogglePlay}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full liquid-btn text-xs font-bold text-[#171717] w-fit"
        >
          {isPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5 text-[#e03153]" />
              <span>Jeda Simulasi</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 text-[#e03153]" />
              <span>Putar Simulasi</span>
            </>
          )}
        </button>
      </div>

      <div className="relative rounded-3xl overflow-hidden bg-[#eae8e4] dark:bg-zinc-900 border border-[#b8bcb3]/70 dark:border-white/15 shadow-xl min-h-[480px] sm:min-h-[520px] flex flex-col justify-between">
        {/* Real Three.js 3D Scene Canvas */}
        <div
          ref={mountRef}
          className="absolute inset-0 w-full h-full z-0 cursor-grab active:cursor-grabbing"
        />

        {/* Client-only Remotion Player timeline driver (avoids SSR Date.now() prerender error) */}
        {mounted && (
          <div className="hidden md:block absolute top-3 right-3 z-20 pointer-events-none">
            <Player
              ref={playerRef}
              component={CkgRemotionComposition}
              durationInFrames={TOTAL_FRAMES}
              compositionWidth={280}
              compositionHeight={165}
              fps={30}
              loop
              autoPlay
              controls={false}
              style={{ width: 280, height: 165, background: "transparent" }}
            />
          </div>
        )}

        {/* Left Editorial Overlay Card */}
        <div className="relative z-10 p-5 sm:p-8 max-w-md pointer-events-none">
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto space-y-4 rounded-2xl bg-white/88 dark:bg-zinc-950/88 backdrop-blur-xl p-5 border border-white/90 dark:border-white/15 shadow-[0_18px_40px_-14px_rgba(23,23,23,0.18)]"
            >
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#e03153]">
                <ActiveIcon className="w-3.5 h-3.5" />
                Langkah {current.step} • Alur CKG
              </span>

              <h3 className="text-2xl sm:text-3xl font-extrabold text-[#171717] dark:text-white leading-tight tracking-tight">
                {current.title}
              </h3>

              <p className="text-xs sm:text-sm text-[#4a5258] dark:text-zinc-300 leading-relaxed">
                {current.desc}
              </p>

              {/* Live Status Mini Card */}
              <div className="rounded-xl bg-[#171717] text-white p-3.5 space-y-2 shadow-md">
                <div className="flex items-center justify-between text-[10px] text-[#e7e9eb]/80">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    {badge.tag}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#e03153] text-white font-bold">
                    {badge.code}
                  </span>
                </div>
                <p className="text-xs font-semibold text-white">{badge.status}</p>
                <a
                  href={badge.href}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#fda4af] hover:text-white transition-colors"
                >
                  <span>{badge.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Step Timeline Bar (01..04) with Smooth Progress Fill */}
        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-2 p-3 sm:p-4 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-xl border-t border-[#b8bcb3]/50 dark:border-white/10">
          {activeSteps.map((s, idx) => {
            const isSel = active === idx;
            return (
              <button
                key={s.step}
                type="button"
                onClick={() => handleSelectStep(idx)}
                className={`relative overflow-hidden text-left px-3.5 py-2.5 rounded-xl transition-all border ${
                  isSel
                    ? "bg-white dark:bg-zinc-900 border-[#e03153] shadow-sm"
                    : "bg-transparent border-transparent hover:bg-white/60 dark:hover:bg-zinc-900/50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10px] font-bold font-mono ${
                      isSel ? "text-[#e03153]" : "text-[#7a868c]"
                    }`}
                  >
                    {s.step}
                  </span>
                  {isSel && <span className="w-1.5 h-1.5 rounded-full bg-[#e03153]" />}
                </div>
                <p
                  className={`text-xs font-bold mt-0.5 truncate ${
                    isSel
                      ? "text-[#171717] dark:text-white"
                      : "text-[#4a5258] dark:text-zinc-400"
                  }`}
                >
                  {s.title}
                </p>
                {isSel && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#e7e9eb] dark:bg-zinc-800">
                    <div
                      className="h-full bg-[#e03153] transition-[width] duration-100 ease-linear"
                      style={{ width: `${isPlaying ? progress : 100}%` }}
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
