"use client";

import React from "react";
import { AbsoluteFill } from "remotion";

export const FRAMES_PER_STEP = 150;
export const TOTAL_FRAMES = FRAMES_PER_STEP * 4;

export const CkgRemotionComposition: React.FC = () => {
  return <AbsoluteFill style={{ backgroundColor: "transparent" }} />;
};
