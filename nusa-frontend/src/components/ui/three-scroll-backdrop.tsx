"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    THREE: any;
  }
}

export function ThreeScrollBackdrop() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let rafId = 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let renderer: any = null;
    let onResize: (() => void) | null = null;
    let onScroll: (() => void) | null = null;
    let onVis: (() => void) | null = null;

    const init = () => {
      if (!container || !window.THREE) return;
      const THREE = window.THREE;
      container.innerHTML = "";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        52,
        window.innerWidth / Math.max(1, window.innerHeight),
        0.1,
        100,
      );
      camera.position.set(0, 1.4, 8.5);

      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: "low-power",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(window.innerWidth, window.innerHeight);
      container.appendChild(renderer.domElement);

      // 3D Wave Particle Field (Slate Grey + Crimson Medical Express 1)
      const COLS = 44;
      const ROWS = 28;
      const COUNT = COLS * ROWS;
      const positions = new Float32Array(COUNT * 3);
      const colors = new Float32Array(COUNT * 3);
      const baseX = new Float32Array(COUNT);
      const baseZ = new Float32Array(COUNT);

      let idx = 0;
      for (let ix = 0; ix < COLS; ix++) {
        for (let iz = 0; iz < ROWS; iz++) {
          const x = (ix - COLS / 2) * 0.42;
          const z = (iz - ROWS / 2) * 0.42;
          baseX[idx] = x;
          baseZ[idx] = z;
          positions[idx * 3] = x;
          positions[idx * 3 + 1] = 0;
          positions[idx * 3 + 2] = z;

          const isAccent = (ix + iz) % 7 === 0;
          if (isAccent) {
            colors[idx * 3] = 0.878;
            colors[idx * 3 + 1] = 0.192;
            colors[idx * 3 + 2] = 0.325;
          } else {
            colors[idx * 3] = 0.48;
            colors[idx * 3 + 1] = 0.525;
            colors[idx * 3 + 2] = 0.55;
          }
          idx++;
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.addAttribute("position", new THREE.BufferAttribute(positions, 3));
      geo.addAttribute("color", new THREE.BufferAttribute(colors, 3));

      const mat = new THREE.PointsMaterial({
        size: 0.085,
        vertexColors: THREE.VertexColors,
        transparent: true,
        opacity: 0.48,
      });

      const points = new THREE.Points(geo, mat);
      points.position.y = -1.6;
      scene.add(points);

      // Subtle 3D Wireframe Rings reacting to scroll
      const ringGeo = new THREE.TorusGeometry(2.8, 0.015, 8, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xe03153,
        wireframe: true,
        transparent: true,
        opacity: 0.16,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(3.2, 0.8, -2.5);
      scene.add(ring);

      const ring2 = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.012, 8, 56),
        new THREE.MeshBasicMaterial({
          color: 0x7a868c,
          wireframe: true,
          transparent: true,
          opacity: 0.2,
        }),
      );
      ring2.position.set(-3.4, -0.4, -2.0);
      scene.add(ring2);

      let targetScroll = window.scrollY;
      let smoothScroll = targetScroll;
      let visible = document.visibilityState === "visible";

      onScroll = () => {
        targetScroll = window.scrollY;
      };
      window.addEventListener("scroll", onScroll, { passive: true });

      onResize = () => {
        if (!renderer) return;
        camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      };
      window.addEventListener("resize", onResize);

      onVis = () => {
        visible = document.visibilityState === "visible";
      };
      document.addEventListener("visibilitychange", onVis);

      let t = 0;
      const animate = () => {
        rafId = requestAnimationFrame(animate);
        if (!visible) return;
        t += 0.018;
        smoothScroll += (targetScroll - smoothScroll) * 0.08;
        const scrollFactor = smoothScroll * 0.0014;

        const posAttr = geo.attributes.position;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < COUNT; i++) {
          const bx = baseX[i];
          const bz = baseZ[i];
          arr[i * 3 + 1] =
            Math.sin(bx * 0.55 + t + scrollFactor * 2.2) * 0.42 +
            Math.cos(bz * 0.55 + t * 0.8 - scrollFactor * 1.6) * 0.35;
        }
        posAttr.needsUpdate = true;

        points.rotation.y = scrollFactor * 0.35 + Math.sin(t * 0.2) * 0.08;
        points.rotation.x = 0.22 + Math.sin(scrollFactor) * 0.08;

        ring.rotation.x = 0.6 + scrollFactor * 1.1 + t * 0.25;
        ring.rotation.y = scrollFactor * 0.9 + t * 0.18;

        ring2.rotation.x = -0.5 - scrollFactor * 0.9 - t * 0.2;
        ring2.rotation.z = scrollFactor * 0.7 + t * 0.15;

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
      if (onScroll) window.removeEventListener("scroll", onScroll);
      if (onVis) document.removeEventListener("visibilitychange", onVis);
      if (renderer) renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none opacity-80 dark:opacity-55"
    />
  );
}
