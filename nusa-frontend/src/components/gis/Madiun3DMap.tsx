"use client";

import { useEffect, useRef, useState } from "react";
import type { GeoFeature, RegionProperties } from "./JiwanLeafletInner";

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    THREE: any;
  }
}

interface Madiun3DMapProps {
  mapScope: "madiun" | "jiwan";
  features: GeoFeature[];
  selectedMetric: "dm" | "ht" | "tbc" | "screened";
  selectedRegion: RegionProperties | null;
  onSelectRegion: (region: RegionProperties) => void;
  isDark?: boolean;
}

function getMetricValue(p: RegionProperties, metric: "dm" | "ht" | "tbc" | "screened"): number {
  if (metric === "dm") return Number(p.dm_cases ?? p.total_dm_cases ?? 0);
  if (metric === "ht") return Number(p.ht_cases ?? p.total_ht_cases ?? 0);
  if (metric === "tbc") return Number(p.tbc_cases ?? 0);
  return Number(p.screened ?? p.total_screened ?? 0);
}

// Refined Medical Express 1 architectural GIS palette (no neon cyan/yellow toy blocks)
function getColorHex(val: number, maxVal: number): number {
  const ratio = maxVal > 0 ? val / maxVal : 0;
  if (ratio >= 0.65) return 0xe03153; // Prioritas Tinggi (Crimson)
  if (ratio >= 0.3) return 0xd97706; // Waspada (Warm Amber)
  return 0x64748b; // Terkendali (Refined Slate)
}

export default function Madiun3DMap({
  mapScope,
  features,
  selectedMetric,
  selectedRegion,
  onSelectRegion,
  isDark = false,
}: Madiun3DMapProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<{ name: string; value: number } | null>(null);
  const onSelectRef = useRef(onSelectRegion);
  onSelectRef.current = onSelectRegion;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !features.length) return;

    let rafId = 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let renderer: any = null;
    let onResize: (() => void) | null = null;
    let onPointerDown: ((e: PointerEvent) => void) | null = null;
    let onPointerMove: ((e: PointerEvent) => void) | null = null;
    let onPointerUp: (() => void) | null = null;
    let onClick: ((e: MouseEvent) => void) | null = null;

    const init = () => {
      if (!container || !window.THREE) return;
      const THREE = window.THREE;
      container.innerHTML = "";

      const w = container.clientWidth || 800;
      const h = container.clientHeight || 540;

      const scene = new THREE.Scene();
      const bgHex = isDark ? 0x0e1116 : 0xedf0f3;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.Fog(bgHex, 15, 34);

      const camera = new THREE.PerspectiveCamera(38, w / Math.max(1, h), 0.1, 60);
      camera.position.set(0, 9.6, 11.2);
      camera.lookAt(0, 0.25, 0);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(renderer.domElement);

      // Studio Lighting
      scene.add(new THREE.AmbientLight(0xffffff, isDark ? 0.42 : 0.48));
      const hemi = new THREE.HemisphereLight(0xffffff, isDark ? 0x1e293b : 0x94a3b8, 0.35);
      scene.add(hemi);

      const dir = new THREE.DirectionalLight(0xfffaf5, 0.85);
      dir.position.set(8, 16, 10);
      dir.castShadow = true;
      dir.shadow.mapSize.width = 1024;
      dir.shadow.mapSize.height = 1024;
      scene.add(dir);

      const mapGroup = new THREE.Group();
      scene.add(mapGroup);

      // Sleek Architectural Base Slab + Fine Grid (attached to mapGroup so polygons never sink into floor)
      const baseSlab = new THREE.Mesh(
        new THREE.CylinderGeometry(5.3, 5.5, 0.18, 48),
        new THREE.MeshPhongMaterial({
          color: isDark ? 0x161b22 : 0xdce1e7,
          shininess: 14,
        }),
      );
      baseSlab.position.y = -0.10;
      baseSlab.receiveShadow = true;
      mapGroup.add(baseSlab);

      const grid = new THREE.GridHelper(10, 18, 0x7a868c, isDark ? 0x27272a : 0xcbd2da);
      grid.position.y = 0;
      mapGroup.add(grid);

      // Helper: Floating 3D Region Label Sprite
      const makeLabelSprite = (text: string, isSel: boolean) => {
        const cv = document.createElement("canvas");
        cv.width = 256;
        cv.height = 64;
        const ctx = cv.getContext("2d")!;
        ctx.clearRect(0, 0, 256, 64);
        ctx.fillStyle = isSel ? "rgba(224,49,83,0.95)" : "rgba(23,23,23,0.82)";
        const pad = 16;
        ctx.font = "bold 22px Poppins, sans-serif";
        const tw = Math.min(220, ctx.measureText(text).width + pad * 2);
        const rx = (256 - tw) / 2;
        ctx.beginPath();
        ctx.roundRect(rx, 14, tw, 36, 18);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, 128, 33, 210);

        const tex = new THREE.CanvasTexture(cv);
        const spMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
        const sp = new THREE.Sprite(spMat);
        sp.scale.set(1.38, 0.35, 1);
        return sp;
      };

      // Compute bounding box
      let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
      const collectPt = (pt: number[]) => {
        if (pt.length >= 2 && Number.isFinite(pt[0]) && Number.isFinite(pt[1])) {
          if (pt[0] < minLng) minLng = pt[0];
          if (pt[0] > maxLng) maxLng = pt[0];
          if (pt[1] < minLat) minLat = pt[1];
          if (pt[1] > maxLat) maxLat = pt[1];
        }
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const walkCoords = (coords: any) => {
        if (!Array.isArray(coords)) return;
        if (typeof coords[0] === "number") collectPt(coords);
        else coords.forEach(walkCoords);
      };

      features.forEach((f) => walkCoords(f.geometry?.coordinates));
      if (!Number.isFinite(minLng)) return;

      const cLng = (minLng + maxLng) / 2;
      const cLat = (minLat + maxLat) / 2;
      const span = Math.max(maxLng - minLng, maxLat - minLat, 0.01);
      const scale = 6.5 / span;

      const toXY = (lng: number, lat: number): [number, number] => [
        (lng - cLng) * scale,
        (lat - cLat) * scale,
      ];

      const maxVal = Math.max(
        1,
        ...features.map((f) => getMetricValue(f.properties, selectedMetric)),
      );

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const interactiveMeshes: any[] = [];

      features.forEach((f) => {
        const val = getMetricValue(f.properties, selectedMetric);
        const norm = val / maxVal;
        const height = 0.22 + norm * 1.15;
        const colHex = getColorHex(val, maxVal);
        const isSelected =
          selectedRegion?.name?.toLowerCase() === f.properties.name?.toLowerCase();

        const geomType = f.geometry?.type;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const coords = f.geometry?.coordinates as any;

        const addPoly = (rings: number[][][], addLabel: boolean) => {
          if (!rings?.length || rings[0].length < 3) return;
          const shape = new THREE.Shape();
          let sx = 0, sy = 0;
          rings[0].forEach((pt, idx) => {
            const [x, y] = toXY(pt[0], pt[1]);
            sx += x;
            sy += y;
            if (idx === 0) shape.moveTo(x, y);
            else shape.lineTo(x, y);
          });
          const cx = sx / rings[0].length;
          const cy = sy / rings[0].length;

          const extrude = new THREE.ExtrudeGeometry(shape, {
            amount: height,
            bevelEnabled: true,
            bevelThickness: 0.04,
            bevelSize: 0.025,
            bevelSegments: 2,
          });
          extrude.rotateX(-Math.PI / 2);

          const mat = new THREE.MeshPhongMaterial({
            color: colHex,
            emissive: isSelected ? 0xe03153 : 0x000000,
            emissiveIntensity: isSelected ? 0.22 : 0,
            shininess: 26,
            specular: 0x2a2a2a,
          });
          const mesh = new THREE.Mesh(extrude, mat);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.userData = { region: f.properties, value: val, baseY: (isSelected ? 0.16 : 0) + 0.05 };
          mesh.position.y = mesh.userData.baseY;
          mapGroup.add(mesh);
          interactiveMeshes.push(mesh);

          const edges = new THREE.EdgesGeometry(extrude, 22);
          const line = new THREE.LineSegments(
            edges,
            new THREE.LineBasicMaterial({
              color: isSelected ? 0xffffff : 0xf1f5f9,
              transparent: true,
              opacity: isSelected ? 0.95 : 0.42,
            }),
          );
          mesh.add(line);

          if (addLabel) {
            const sp = makeLabelSprite(f.properties.name, isSelected);
            sp.position.set(cx, height + 0.32, -cy);
            mesh.add(sp);
          }
        };

        if (geomType === "Polygon") {
          addPoly(coords, true);
        } else if (geomType === "MultiPolygon") {
          coords.forEach((poly: number[][][], pi: number) => addPoly(poly, pi === 0));
        } else if (geomType === "Point" && Array.isArray(coords)) {
          const [x, y] = toXY(coords[0], coords[1]);
          const colGeo = new THREE.CylinderGeometry(0.22, 0.26, height, 20);
          const mat = new THREE.MeshPhongMaterial({
            color: colHex,
            emissive: isSelected ? 0xe03153 : 0x000000,
            emissiveIntensity: isSelected ? 0.25 : 0,
            shininess: 30,
          });
          const cyl = new THREE.Mesh(colGeo, mat);
          cyl.position.set(x, height / 2 + 0.05, -y);
          cyl.castShadow = true;
          cyl.userData = { region: f.properties, value: val, baseY: height / 2 + 0.05 };
          mapGroup.add(cyl);
          interactiveMeshes.push(cyl);

          const sp = makeLabelSprite(f.properties.name, isSelected);
          sp.position.set(0, height / 2 + 0.35, 0);
          cyl.add(sp);
        }
      });

      // Drag Orbit + Raycaster Hover/Click
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let dragging = false;
      let prevX = 0;
      let prevY = 0;
      let rotY = -0.22;
      let rotX = 0.08;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let hoveredMesh: any = null;

      onPointerDown = (e: PointerEvent) => {
        dragging = true;
        prevX = e.clientX;
        prevY = e.clientY;
      };
      onPointerUp = () => {
        dragging = false;
      };
      onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        if (dragging) {
          rotY += (e.clientX - prevX) * 0.008;
          rotX = Math.max(-0.32, Math.min(0.42, rotX + (e.clientY - prevY) * 0.006));
          prevX = e.clientX;
          prevY = e.clientY;
          return;
        }
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        if (hits.length > 0) {
          const hit = hits[0].object;
          if (hoveredMesh !== hit) {
            hoveredMesh = hit;
            setHovered({ name: hit.userData.region.name, value: hit.userData.value });
            container.style.cursor = "pointer";
          }
        } else if (hoveredMesh) {
          hoveredMesh = null;
          setHovered(null);
          container.style.cursor = "grab";
        }
      };

      onClick = (e: MouseEvent) => {
        const rect = container.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        if (hits.length > 0) {
          const region = hits[0].object.userData.region as RegionProperties;
          onSelectRef.current(region);
        }
      };

      container.addEventListener("pointerdown", onPointerDown);
      window.addEventListener("pointerup", onPointerUp);
      container.addEventListener("pointermove", onPointerMove);
      container.addEventListener("click", onClick);

      onResize = () => {
        if (!renderer || !container) return;
        const nw = container.clientWidth || 800;
        const nh = container.clientHeight || 540;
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
        t += 0.008;
        if (!dragging) rotY += Math.sin(t * 0.35) * 0.0006;
        mapGroup.rotation.y += (rotY - mapGroup.rotation.y) * 0.08;
        mapGroup.rotation.x += (rotX - mapGroup.rotation.x) * 0.08;

        interactiveMeshes.forEach((m) => {
          const targetY = m === hoveredMesh ? m.userData.baseY + 0.2 : m.userData.baseY;
          m.position.y += (targetY - m.position.y) * 0.14;
        });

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
      if (onPointerDown && container) container.removeEventListener("pointerdown", onPointerDown);
      if (onPointerUp) window.removeEventListener("pointerup", onPointerUp);
      if (onPointerMove && container) container.removeEventListener("pointermove", onPointerMove);
      if (onClick && container) container.removeEventListener("click", onClick);
      if (renderer) renderer.dispose();
    };
  }, [features, selectedMetric, selectedRegion, isDark, mapScope]);

  return (
    <div className="relative w-full h-full select-none overflow-hidden">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute bottom-3 right-3 z-20 px-3 py-1.5 rounded-full bg-[#171717]/85 text-white text-[10px] font-semibold backdrop-blur-md">
        {hovered
          ? `${mapScope === "madiun" ? "Kec." : "Desa"} ${hovered.name} • Nilai: ${hovered.value.toLocaleString("id-ID")} (Klik untuk detail)`
          : "Seret untuk putar Peta 3D • Klik wilayah untuk detail"}
      </div>
    </div>
  );
}
