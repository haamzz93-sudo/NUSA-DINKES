"use client";

import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

const STORAGE_KEY = "nusa_ui_sound_enabled";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  return audioCtx;
}

export type UiSoundKind = "click" | "primary" | "toggle" | "success" | "error";

export function isUiSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === null ? true : val === "1";
  } catch {
    return true;
  }
}

function scheduleTone(ctx: AudioContext, kind: UiSoundKind) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  if (kind === "primary") {
    // Crisp, clear upward pop for primary CTAs & submit buttons
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.065);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.start(now);
    osc.stop(now + 0.14);
    return;
  }

  if (kind === "toggle") {
    // Soft audible tap for accordions, theme switch & checkboxes
    osc.type = "sine";
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.start(now);
    osc.stop(now + 0.1);
    return;
  }

  if (kind === "success") {
    // Pleasant two-note chime (D5 -> A5)
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.start(now);
    osc.stop(now + 0.25);
    return;
  }

  if (kind === "error") {
    // Soft low bump
    osc.type = "triangle";
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.start(now);
    osc.stop(now + 0.19);
    return;
  }

  // Default clearly audible UI "plip" for buttons, nav links & tabs
  osc.type = "triangle";
  osc.frequency.setValueAtTime(640, now);
  osc.frequency.exponentialRampToValueAtTime(380, now + 0.05);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
  osc.start(now);
  osc.stop(now + 0.09);
}

export function playUiSound(kind: UiSoundKind = "click") {
  if (!isUiSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === "suspended") {
      ctx
        .resume()
        .then(() => scheduleTone(ctx, kind))
        .catch(() => {});
    } else {
      scheduleTone(ctx, kind);
    }
  } catch {
    // Audio playback silently ignored if browser blocks it
  }
}

export function UiSoundProvider() {
  const [enabled, setEnabled] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setEnabled(isUiSoundEnabled());
  }, []);

  useEffect(() => {
    // Pre-unlock AudioContext on first touch/pointer gesture so clicks sound instant
    const unlock = () => {
      const ctx = getAudioContext();
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    };

    const onPointerClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest(
        'button, a[href], [role="button"], [role="tab"], input[type="checkbox"], input[type="radio"]'
      ) as HTMLElement | null;
      if (!interactive) return;
      if (interactive.dataset.noSound === "true") return;
      if ((interactive as HTMLButtonElement).disabled) return;
      if (interactive.getAttribute("aria-disabled") === "true") return;

      const cls = interactive.className || "";
      const isPrimary =
        interactive.getAttribute("type") === "submit" ||
        (typeof cls === "string" && (cls.includes("bg-[#e03153]") || cls.includes("btn pri")));
      const isToggle =
        interactive.hasAttribute("aria-expanded") ||
        interactive.getAttribute("aria-label") === "Toggle theme" ||
        interactive.matches('input[type="checkbox"], input[type="radio"]');

      playUiSound(isPrimary ? "primary" : isToggle ? "toggle" : "click");
    };

    const onNotify = (e: Event) => {
      const status = (e as CustomEvent<{ status?: string }>).detail?.status;
      if (status === "success") playUiSound("success");
      else if (status === "error") playUiSound("error");
    };

    window.addEventListener("pointerdown", unlock, { passive: true, once: true });
    document.addEventListener("click", onPointerClick, { capture: true, passive: true });
    window.addEventListener("nusa-island-notify", onNotify);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      document.removeEventListener("click", onPointerClick, { capture: true });
      window.removeEventListener("nusa-island-notify", onNotify);
    };
  }, []);

  const toggleSound = () => {
    const next = !enabled;
    setEnabled(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // ignore
    }
    if (next) {
      playUiSound("primary");
    }
  };

  if (!mounted) return null;

  return (
    <button
      type="button"
      data-no-sound="true"
      onClick={toggleSound}
      title={enabled ? "Suara tombol aktif (klik untuk bisukan)" : "Suara tombol dibisukan (klik untuk aktifkan)"}
      aria-label={enabled ? "Matikan suara tombol" : "Aktifkan suara tombol"}
      className="fixed bottom-4 right-4 z-40 w-9 h-9 rounded-full liquid-glass border border-[#b8bcb3]/60 dark:border-zinc-700/70 flex items-center justify-center text-[#171717] dark:text-zinc-200 hover:border-[#e03153] hover:text-[#e03153] shadow-md transition-all cursor-pointer"
    >
      {enabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-60" />}
    </button>
  );
}
