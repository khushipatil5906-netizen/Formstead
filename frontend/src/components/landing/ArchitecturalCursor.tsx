"use client";

import React, { useEffect, useRef } from "react";

export function ArchitecturalCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced || !ringRef.current) return;

    const ring = ringRef.current;
    const dot = dotRef.current;
    const lbl = labelRef.current;

    let raf = 0;
    let tx = -100;
    let ty = -100;
    let cx = -100;
    let cy = -100;
    let currentSize = 30;
    let targetSize = 30;
    let lastLabel = "";
    let visible = false;

    const onMove = (e: MouseEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        visible = true;
        cx = tx;
        cy = ty;
        ring.style.opacity = "1";
      }
      const el = (e.target as HTMLElement | null)?.closest("[data-cursor]") as HTMLElement | null;
      const nextLabel = el?.dataset.cursor || "";
      if (nextLabel !== lastLabel) {
        lastLabel = nextLabel;
        if (lbl) lbl.textContent = nextLabel;
        if (dot) dot.style.opacity = nextLabel ? "0" : "1";
        targetSize = nextLabel ? 64 : 30;
      }
    };

    const onLeave = () => {
      visible = false;
      ring.style.opacity = "0";
    };

    const onDown = () => {
      targetSize = lastLabel ? 56 : 22;
    };

    const onUp = () => {
      targetSize = lastLabel ? 64 : 30;
    };

    const tick = () => {
      cx += (tx - cx) * 0.28;
      cy += (ty - cy) * 0.28;
      currentSize += (targetSize - currentSize) * 0.24;
      const half = currentSize / 2;
      ring.style.width = `${currentSize}px`;
      ring.style.height = `${currentSize}px`;
      ring.style.transform = `translate3d(${cx - half}px, ${cy - half}px, 0)`;
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("mousedown", onDown, { passive: true });
    window.addEventListener("mouseup", onUp, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  return (
    <div
      ref={ringRef}
      style={{ opacity: 0, width: 30, height: 30 }}
      className="fixed top-0 left-0 z-[90] pointer-events-none hidden lg:flex items-center justify-center rounded-full border border-[#D9A86C]/85 bg-[#1B1E21]/18 will-change-transform"
      aria-hidden="true"
    >
      <span ref={dotRef} className="h-1 w-1 rounded-full bg-[#D9A86C] transition-opacity duration-150" />
      <span
        ref={labelRef}
        className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#F4F1EB] font-medium"
      />
    </div>
  );
}
