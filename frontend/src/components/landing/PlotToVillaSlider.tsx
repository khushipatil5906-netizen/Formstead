"use client";

import React, { useRef, useState } from "react";

export function PlotToVillaSlider() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(52);
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplit(Math.max(4, Math.min(96, pct)));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9BA0A6]">
        <span className="text-[#D9A86C]">Interactive Study · Drag Shutter</span>
        <span>01 Raw Surveyed Plot ↔ 02 Built Courtyard Villa</span>
      </div>

      <div
        ref={containerRef}
        data-cursor="DRAG"
        role="slider"
        tabIndex={0}
        aria-label="Compare raw Indian plot to built contemporary villa"
        aria-valuemin={4}
        aria-valuemax={96}
        aria-valuenow={Math.round(split)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setSplit((v) => Math.max(4, v - 4));
          if (e.key === "ArrowRight") setSplit((v) => Math.min(96, v + 4));
        }}
        onPointerDown={(e) => {
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging) updateFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        className="relative aspect-[16/9] sm:aspect-[21/9] w-full overflow-hidden border border-[#F4F1EB]/16 bg-[#24282C] select-none touch-none cursor-ew-resize"
      >
        {/* Right / Bottom Layer: Built Villa */}
        <img
          src="/assets/hero/hero-03-loggia.webp"
          alt="Finished cantilevered travertine and teak Indian villa at dusk"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover pointer-events-none"
        />

        {/* Left / Clipped Layer: Raw Surveyed Plot */}
        <div
          className="absolute inset-0 overflow-hidden will-change-[clip-path]"
          style={{ clipPath: `inset(0 ${(100 - split).toFixed(2)}% 0 0)` }}
        >
          <img
            src="/assets/hero/hero-01-plot.webp"
            alt="Bare surveyed Pune residential plot at golden hour"
            draggable={false}
            className="h-full w-full object-cover pointer-events-none"
          />
          <div className="absolute bottom-4 left-4 bg-[#1B1E21]/82 backdrop-blur-sm border border-[#F4F1EB]/20 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#F4F1EB]">
            Before · 5.0 Guntha Raw Plot
          </div>
        </div>

        <div className="absolute bottom-4 right-4 bg-[#1B1E21]/82 backdrop-blur-sm border border-[#D9A86C]/45 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#D9A86C]">
          After · Validated Concept Studio
        </div>

        {/* Hairline Vertical Shutter Handle */}
        <div
          className="absolute top-0 bottom-0 w-px bg-[#F4F1EB] pointer-events-none"
          style={{ left: `${split}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-10 w-10 rounded-full border border-[#F4F1EB] bg-[#1B1E21]/85 flex items-center justify-center font-mono text-[10px] text-[#D9A86C] shadow-lg">
            ↔
          </div>
        </div>
      </div>
    </div>
  );
}
