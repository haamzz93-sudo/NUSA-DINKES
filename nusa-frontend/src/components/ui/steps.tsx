"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type StepStatus = "complete" | "current" | "upcoming" | "error";
export type StepsOrientation = "horizontal" | "vertical";
export type StepsSize = "sm" | "md" | "lg";

export interface StepItem {
  title: ReactNode;
  description?: ReactNode;
  status?: StepStatus;
  icon?: ReactNode;
}

export interface StepsProps extends Omit<HTMLAttributes<HTMLOListElement>, "onChange"> {
  items: StepItem[];
  /** Zero-based index of the step in progress. */
  current: number;
  orientation?: StepsOrientation;
  clickable?: boolean;
  onStepChange?: (index: number) => void;
  size?: StepsSize;
  showArrows?: boolean;
  "aria-label"?: string;
}

const SIZE_CLASSES: Record<StepsSize, { marker: string; title: string; pad: string }> = {
  sm: { marker: "w-6 h-6 text-[10px]", title: "text-xs", pad: "px-3 py-2" },
  md: { marker: "w-7 h-7 text-[11px]", title: "text-xs sm:text-[13px]", pad: "px-3.5 py-2.5" },
  lg: { marker: "w-8 h-8 text-xs", title: "text-sm", pad: "px-4 py-3" },
};

export function Steps({
  items = [],
  current,
  orientation = "horizontal",
  clickable = false,
  onStepChange,
  size = "md",
  showArrows = true,
  className,
  "aria-label": ariaLabel = "Progress",
  ...rest
}: StepsProps) {
  const statusAt = (index: number): StepStatus =>
    items[index]?.status ??
    (index < current ? "complete" : index === current ? "current" : "upcoming");

  const sz = SIZE_CLASSES[size];
  const progressPct =
    items.length > 1 ? Math.min(100, Math.max(0, (current / (items.length - 1)) * 100)) : 100;

  return (
    <div className={cn("w-full space-y-2.5", className)}>
      {/* Top Animated Progress Bar */}
      {orientation === "horizontal" && items.length > 1 && (
        <div className="relative h-1.5 w-full rounded-full bg-[#e7e9eb] dark:bg-zinc-800 overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#171717] via-[#e03153] to-[#e03153]"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
          />
        </div>
      )}

      <ol
        {...rest}
        aria-label={ariaLabel}
        data-slot="steps"
        data-orientation={orientation}
        className={cn(
          orientation === "vertical"
            ? "flex flex-col gap-2"
            : "grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-2",
        )}
      >
        {items.map((item, index) => {
          const status = statusAt(index);
          const isLast = index === items.length - 1;
          const interactive = clickable && status !== "upcoming";
          const numLabel = String(index + 1).padStart(2, "0");

          const cardCls = cn(
            "relative flex items-center gap-2.5 rounded-2xl border backdrop-blur-xl transition-all text-left w-full lg:flex-1 min-w-0",
            sz.pad,
            status === "current"
              ? "bg-[#171717]/92 text-white border-white/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_10px_28px_-10px_rgba(23,23,23,0.45)] dark:bg-white/95 dark:text-[#171717] dark:border-white"
              : status === "complete"
              ? "bg-white/78 dark:bg-zinc-900/78 text-[#171717] dark:text-white border-[#e03153]/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_8px_22px_-12px_rgba(23,23,23,0.12)]"
              : status === "error"
              ? "bg-rose-50/85 dark:bg-rose-950/40 text-[#e03153] border-[#e03153]/50"
              : "bg-white/62 dark:bg-zinc-900/55 text-[#7a868c] dark:text-zinc-400 border-white/75 dark:border-zinc-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.75)]",
            interactive && "cursor-pointer hover:border-[#e03153] active:scale-[0.98]",
          );

          const markerEl = (
            <span
              aria-hidden
              className={cn(
                "rounded-full font-mono font-bold flex items-center justify-center shrink-0 transition-all",
                sz.marker,
                status === "current"
                  ? "bg-[#e03153] text-white ring-4 ring-[#e03153]/25"
                  : status === "complete"
                  ? "bg-[#e03153] text-white"
                  : status === "error"
                  ? "bg-[#e03153] text-white"
                  : "bg-[#e7e9eb] dark:bg-zinc-800 text-[#7a868c] dark:text-zinc-400",
              )}
            >
              {item.icon ??
                (status === "complete" ? (
                  <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                ) : status === "error" ? (
                  <AlertCircle className="w-3.5 h-3.5" />
                ) : (
                  numLabel
                ))}
            </span>
          );

          const inner = (
            <>
              {markerEl}
              <span className="min-w-0 flex-1">
                <span className={cn("block font-bold truncate", sz.title)}>{item.title}</span>
                {item.description && (
                  <span
                    className={cn(
                      "block text-[10px] truncate mt-0.5",
                      status === "current"
                        ? "text-white/75 dark:text-[#171717]/75"
                        : "text-[#7a868c] dark:text-zinc-400",
                    )}
                  >
                    {item.description}
                  </span>
                )}
              </span>
            </>
          );

          return (
            <li
              key={index}
              data-slot="step"
              data-status={status}
              aria-current={status === "current" ? "step" : undefined}
              className="flex items-center gap-2 lg:flex-1 min-w-0"
            >
              {clickable ? (
                <button
                  type="button"
                  disabled={!interactive}
                  onClick={() => onStepChange?.(index)}
                  className={cardCls}
                >
                  {inner}
                </button>
              ) : (
                <div className={cardCls}>{inner}</div>
              )}

              {!isLast && showArrows && orientation === "horizontal" && (
                <div
                  aria-hidden
                  className="hidden lg:flex items-center justify-center shrink-0 text-[#7a868c]"
                >
                  <ArrowRight
                    className={cn(
                      "w-4 h-4 transition-colors",
                      index < current ? "text-[#e03153]" : "text-[#b8bcb3] dark:text-zinc-700",
                    )}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default Steps;
