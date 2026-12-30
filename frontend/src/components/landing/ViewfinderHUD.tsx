"use client";

import React from "react";

export function ViewfinderBrackets({ tone = "light" }: { tone?: "light" | "dark" }) {
  const c = tone === "light" ? "border-[#F4F1EB]/45" : "border-[#1C1B19]/30";
  return (
    <div className="pointer-events-none absolute inset-4 sm:inset-8 z-20" aria-hidden="true">
      <span className={`absolute top-0 left-0 h-5 w-5 border-t border-l ${c}`} />
      <span className={`absolute top-0 right-0 h-5 w-5 border-t border-r ${c}`} />
      <span className={`absolute bottom-0 left-0 h-5 w-5 border-b border-l ${c}`} />
      <span className={`absolute bottom-0 right-0 h-5 w-5 border-b border-r ${c}`} />
    </div>
  );
}

export function formatTimecode(progress: number): string {
  const clamped = Math.max(0, Math.min(1, progress));
  const totalFrames = Math.floor(clamped * 36 * 24);
  const ff = totalFrames % 24;
  const totalSec = Math.floor(totalFrames / 24);
  const ss = totalSec % 60;
  const mm = Math.floor(totalSec / 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `TC 00:${pad(mm)}:${pad(ss)}:${pad(ff)}`;
}
