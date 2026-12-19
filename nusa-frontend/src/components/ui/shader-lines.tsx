"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    THREE: any;
  }
}

export function ShaderAnimation({ className = "" }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    camera: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    scene: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    renderer: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    uniforms: any;
    animationId: number | null;
    onResize?: () => void;
  }>({
    camera: null,
    scene: null,
    renderer: null,
    uniforms: null,
    animationId: null,
  });

  useEffect(() => {
    const existing = document.querySelector(
      'script[data-three-r89="true"]',
    ) as HTMLScriptElement | null;

    const initThreeJS = () => {
      if (!containerRef.current || !window.THREE) return;

      const THREE = window.THREE;
      const container = containerRef.current;
      container.innerHTML = "";

      const camera = new THREE.Camera();
      camera.position.z = 1;

      const scene = new THREE.Scene();
      const geometry = new THREE.PlaneBufferGeometry(2, 2);

      const uniforms = {
        time: { type: "f", value: 1.0 },
        resolution: { type: "v2", value: new THREE.Vector2() },
      };

      const vertexShader = `
        void main() {
          gl_Position = vec4( position, 1.0 );
        }
      `;

      const fragmentShader = `
        precision highp float;
        uniform vec2 resolution;
        uniform float time;

        float random (in float x) {
          return fract(sin(x)*1e4);
        }

        void main(void) {
          vec2 uv = (gl_FragCoord.xy * 2.0 - resolution.xy) / min(resolution.x, resolution.y);

          vec2 fMosaicScal = vec2(4.0, 2.0);
          vec2 vScreenSize = vec2(256.0, 256.0);
          uv.x = floor(uv.x * vScreenSize.x / fMosaicScal.x) / (vScreenSize.x / fMosaicScal.x);
          uv.y = floor(uv.y * vScreenSize.y / fMosaicScal.y) / (vScreenSize.y / fMosaicScal.y);

          float t = time*0.055+random(uv.x)*0.35;
          float lineWidth = 0.00085;

          float intensity = 0.0;
          for(int i=0; i < 5; i++){
            intensity += lineWidth*float(i*i) / max(0.002, abs(fract(t + float(i)*0.012) - length(uv)));
          }

          /* Medical Express 1: slate-charcoal base with crimson (#e03153) pulse lines */
          vec3 baseCol = vec3(0.07, 0.08, 0.09);
          vec3 crimson = vec3(0.878, 0.192, 0.325);
          vec3 silver = vec3(0.65, 0.70, 0.74);
          vec3 col = baseCol + mix(silver, crimson, 0.65) * clamp(intensity, 0.0, 1.4);

          gl_FragColor = vec4(col, 1.0);
        }
      `;

      const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
      });

      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      container.appendChild(renderer.domElement);

      let isVisible = true;
      const io = new IntersectionObserver(([entry]) => {
        isVisible = entry.isIntersecting;
      });
      io.observe(container);

      const onWindowResize = () => {
        if (!container) return;
        const rect = container.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        renderer.setSize(rect.width, rect.height);
        uniforms.resolution.value.x = renderer.domElement.width;
        uniforms.resolution.value.y = renderer.domElement.height;
      };

      sceneRef.current = {
        camera,
        scene,
        renderer,
        uniforms,
        animationId: null,
        onResize: () => {
          onWindowResize();
        },
      };

      onWindowResize();
      window.addEventListener("resize", onWindowResize, false);

      const animate = () => {
        sceneRef.current.animationId = requestAnimationFrame(animate);
        if (!isVisible || document.visibilityState !== "visible") return;
        uniforms.time.value += 0.04;
        renderer.render(scene, camera);
      };

      animate();
    };

    if (window.THREE) {
      initThreeJS();
    } else if (existing) {
      existing.addEventListener("load", initThreeJS, { once: true });
    } else {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/89/three.min.js";
      script.setAttribute("data-three-r89", "true");
      script.onload = initThreeJS;
      document.head.appendChild(script);
    }

    return () => {
      if (sceneRef.current.animationId) {
        cancelAnimationFrame(sceneRef.current.animationId);
      }
      if (sceneRef.current.onResize) {
        window.removeEventListener("resize", sceneRef.current.onResize);
      }
      if (sceneRef.current.renderer) {
        sceneRef.current.renderer.dispose();
      }
    };
  }, []);

  return <div ref={containerRef} className={`w-full h-full absolute inset-0 ${className}`} />;
}
