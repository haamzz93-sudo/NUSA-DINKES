"use client";

import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

export function Scroll3DSection({
  id,
  className = "",
  tilt = 10,
  children,
}: {
  id?: string;
  className?: string;
  tilt?: number;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "center center"],
  });

  const rotateX = useTransform(scrollYProgress, [0, 1], [tilt, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.95, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [32, 0]);
  const opacity = useTransform(scrollYProgress, [0, 0.35, 1], [0.55, 0.92, 1]);

  return (
    <div
      id={id}
      ref={ref}
      className={`scroll-mt-24 ${className}`}
      style={{ perspective: "1100px" }}
    >
      <motion.div
        style={{ rotateX, scale, y, opacity }}
        className="transform-gpu origin-center"
      >
        {children}
      </motion.div>
    </div>
  );
}
