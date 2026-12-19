"use client";

import React, { forwardRef, useRef } from "react";
import {
  Activity,
  Cpu,
  Database,
  MapPin,
  Scan,
  Stethoscope,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AnimatedBeam } from "@/components/ui/animated-beam";

const PipelineNode = forwardRef<
  HTMLDivElement,
  {
    className?: string;
    label: string;
    sub?: string;
    highlight?: boolean;
    children?: React.ReactNode;
  }
>(({ className, label, sub, highlight = false, children }, ref) => {
  return (
    <div className="z-10 flex flex-col items-center gap-1.5 text-center">
      <div
        ref={ref}
        className={cn(
          "flex size-13 sm:size-14 items-center justify-center rounded-2xl border backdrop-blur-xl transition-transform duration-300 hover:scale-105",
          highlight
            ? "bg-[#e03153] text-white border-white/40 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.55),0_14px_30px_-8px_rgba(224,49,83,0.55)] size-16 sm:size-20 rounded-3xl"
            : "liquid-glass text-[#171717] dark:text-white border-[#b8bcb3]/70 dark:border-white/15 shadow-md",
          className,
        )}
      >
        {children}
      </div>
      <div className="leading-tight">
        <span className="block text-[11px] sm:text-xs font-bold text-[#171717] dark:text-white">
          {label}
        </span>
        {sub && (
          <span className="block text-[10px] text-[#7a868c] dark:text-zinc-400">
            {sub}
          </span>
        )}
      </div>
    </div>
  );
});

PipelineNode.displayName = "PipelineNode";

export function NusaPipelineBeam() {
  const containerRef = useRef<HTMLDivElement>(null);
  const tbcRef = useRef<HTMLDivElement>(null);
  const ckgRef = useRef<HTMLDivElement>(null);
  const ocrRef = useRef<HTMLDivElement>(null);
  const aiHubRef = useRef<HTMLDivElement>(null);
  const doctorRef = useRef<HTMLDivElement>(null);
  const gisRef = useRef<HTMLDivElement>(null);
  const satusehatRef = useRef<HTMLDivElement>(null);

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#e03153]">
            Arsitektur Alur Data Real-Time
          </span>
          <h2 className="text-2xl font-bold text-[#171717] dark:text-white mt-0.5">
            Alur Hybrid AI (CNN × MedGemma 2) &amp; Layanan CKG
          </h2>
        </div>
        <span className="text-xs text-[#7a868c] dark:text-zinc-400">
          Dari skrining warga &amp; loket Puskesmas hingga Peta GIS &amp; SATUSEHAT
        </span>
      </div>

      <div
        ref={containerRef}
        className="relative flex min-h-[340px] sm:min-h-[370px] w-full items-center justify-center overflow-hidden rounded-3xl liquid-glass p-6 sm:p-10"
      >
        <div className="flex size-full max-w-4xl items-center justify-between gap-4 sm:gap-10">
          {/* Left Inputs: Citizens & Field */}
          <div className="flex flex-col justify-between gap-6 sm:gap-8">
            <PipelineNode ref={tbcRef} label="Cek Mandiri TBC" sub="Gejala & Foto X-Ray">
              <Stethoscope className="w-5 h-5 text-[#e03153]" />
            </PipelineNode>
            <PipelineNode ref={ckgRef} label="Mobil CKG & Rontgen" sub="Skrining Keliling">
              <Activity className="w-5 h-5 text-[#7a868c] dark:text-zinc-200" />
            </PipelineNode>
            <PipelineNode ref={ocrRef} label="e-KTP OCR 2 Detik" sub="Registrasi Cepat">
              <Scan className="w-5 h-5 text-[#7a868c] dark:text-zinc-200" />
            </PipelineNode>
          </div>

          {/* Center Hub: Hybrid AI */}
          <div className="flex flex-col items-center justify-center">
            <PipelineNode
              ref={aiHubRef}
              highlight
              label="NUSA Hybrid AI"
              sub="DenseNet121 × MedGemma 2"
            >
              <Cpu className="w-7 h-7 sm:w-8 sm:h-8" />
            </PipelineNode>
          </div>

          {/* Right Outputs: Clinical & GIS */}
          <div className="flex flex-col justify-between gap-6 sm:gap-8">
            <PipelineNode ref={doctorRef} label="Dokter Paru (Sp.P)" sub="Verifikasi Klinis">
              <UserCheck className="w-5 h-5 text-[#e03153]" />
            </PipelineNode>
            <PipelineNode ref={gisRef} label="Peta GIS Madiun" sub="Klaster 15 Kec.">
              <MapPin className="w-5 h-5 text-[#e03153]" />
            </PipelineNode>
            <PipelineNode ref={satusehatRef} label="SATUSEHAT FHIR" sub="Kemenkes RI">
              <Database className="w-5 h-5 text-[#7a868c] dark:text-zinc-200" />
            </PipelineNode>
          </div>
        </div>

        <AnimatedBeam
          containerRef={containerRef}
          fromRef={tbcRef}
          toRef={aiHubRef}
          curvature={-55}
          endYOffset={-12}
          duration={3.8}
        />
        <AnimatedBeam
          containerRef={containerRef}
          fromRef={ckgRef}
          toRef={aiHubRef}
          gradientStartColor="#7a868c"
          gradientStopColor="#e03153"
          duration={4.2}
        />
        <AnimatedBeam
          containerRef={containerRef}
          fromRef={ocrRef}
          toRef={aiHubRef}
          curvature={55}
          endYOffset={12}
          gradientStartColor="#7a868c"
          gradientStopColor="#e03153"
          duration={4.6}
        />

        <AnimatedBeam
          containerRef={containerRef}
          fromRef={aiHubRef}
          toRef={doctorRef}
          curvature={-55}
          startYOffset={-12}
          duration={3.8}
          delay={0.4}
        />
        <AnimatedBeam
          containerRef={containerRef}
          fromRef={aiHubRef}
          toRef={gisRef}
          duration={4.1}
          delay={0.7}
        />
        <AnimatedBeam
          containerRef={containerRef}
          fromRef={aiHubRef}
          toRef={satusehatRef}
          curvature={55}
          startYOffset={12}
          gradientStartColor="#e03153"
          gradientStopColor="#7a868c"
          duration={4.5}
          delay={1.0}
        />
      </div>
    </section>
  );
}
