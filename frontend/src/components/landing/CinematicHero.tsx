"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowRight } from "lucide-react";
import { ViewfinderBrackets, formatTimecode } from "./ViewfinderHUD";

// Client-only dynamic mount for WebGL flythrough (SSR-safe!)
const HeroScene3D = dynamic(
  () => import("./HeroScene3D").then((m) => m.HeroScene3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-[#E5C7A5] flex items-center justify-center font-mono text-[10px] uppercase tracking-[0.16em] text-[#1C1B19]/60">
        Initializing 3D Site Flythrough...
      </div>
    ),
  }
);

const CHAPTERS = [
  {
    id: "plot",
    rail: "01 THE PLOT",
    kicker: "PUNE · DECCAN PLATEAU · 5.0 GUNTHA",
    headline: "FORMSTEAD",
    italic: "Step inside your plot before steel hits soil.",
    caption: "Scroll continuously as a real 3D Indian villa rises out of surveyed land, opens its loggia, and welcomes you inside.",
    at: 0.0,
    isWordmark: true,
  },
  {
    id: "form",
    rail: "02 THE FORM",
    kicker: "02 / LIVE 3D MASSING",
    headline: "FROM NOTHING,",
    italic: "a form.",
    caption: "Travertine plinth, concrete walls, Burma teak soffits, and cantilevered slabs extruding straight from your setbacks.",
    at: 0.30,
    isWordmark: false,
  },
  {
    id: "loggia",
    rail: "03 THE LOGGIA",
    kicker: "03 / SERVICES & ENTRY",
    headline: "PASS THROUGH",
    italic: "every threshold.",
    caption: "Glide straight through the bronze sliding glass while warm evening lighting ignites across the interior.",
    at: 0.56,
    isWordmark: false,
  },
  {
    id: "interior",
    rail: "04 THE INTERIOR",
    kicker: "04 / TWILIGHT STUDY",
    headline: "EVERY RUPEE,",
    italic: "accounted.",
    caption: "Every surface, fixture, solar watt, and ₹ BOQ line item connected inside one concept feasibility studio.",
    at: 0.80,
    isWordmark: false,
  },
] as const;

export function CinematicHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const textRefs = useRef<(HTMLDivElement | null)[]>([]);
  const railRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const railLineRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const kickerRef = useRef<HTMLSpanElement>(null);
  const timecodeRef = useRef<HTMLSpanElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const el = sectionRef.current;
      if (!el) return;
      const max = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, (window.scrollY - el.offsetTop) / max));
      progressRef.current = p;

      // Active chapter
      let activeIdx = 0;
      for (let i = 0; i < CHAPTERS.length; i++) {
        if (Math.abs(p - CHAPTERS[i].at) < Math.abs(p - CHAPTERS[activeIdx].at)) {
          activeIdx = i;
        }
      }

      // Final gentle rounded-frame pullback (pure GPU scale, zero clip-path rasterization)
      const insetT = Math.max(0, Math.min(1, (p - 0.88) / 0.12));
      if (frameRef.current) {
        const sc = 1 - insetT * 0.085;
        frameRef.current.style.transform = `scale(${sc.toFixed(4)})`;
        frameRef.current.style.borderRadius = insetT > 0.01 ? `${(insetT * 20).toFixed(0)}px` : "0px";
      }

      // Crisp non-overlapping chapter typography reveals
      textRefs.current.forEach((node, i) => {
        if (!node) return;
        const dist = Math.abs(p - CHAPTERS[i].at);
        const op = insetT > 0.2 ? 0 : Math.max(0, Math.min(1, 1.2 - dist * 8.2));
        const ty = (p - CHAPTERS[i].at) * -90;
        node.style.opacity = op.toFixed(2);
        node.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
      });

      // Final CTA overlay
      if (ctaRef.current) {
        const ctaOp = Math.max(0, (insetT - 0.2) / 0.8);
        ctaRef.current.style.opacity = ctaOp.toFixed(2);
        ctaRef.current.style.pointerEvents = ctaOp > 0.35 ? "auto" : "none";
      }

      if (kickerRef.current) kickerRef.current.textContent = CHAPTERS[activeIdx].kicker;
      if (timecodeRef.current) timecodeRef.current.textContent = formatTimecode(p);
      if (statusRef.current) {
        statusRef.current.textContent =
          p < 0.05 ? "SCROLL TO FLY INSIDE ↓" : `${Math.round(p * 100)}% · CAMERA DOLLY`;
      }
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(0.02, p).toFixed(4)})`;
      }
      railRefs.current.forEach((btn, i) => {
        if (btn) btn.style.opacity = i === activeIdx ? "1" : "0.42";
      });
      railLineRefs.current.forEach((line, i) => {
        if (!line) return;
        line.style.width = i === activeIdx ? "26px" : "10px";
        line.style.backgroundColor = i === activeIdx ? "#D9A86C" : "rgba(244,241,235,0.4)";
      });
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="process"
      className="relative bg-[#1B1E21] h-[420vh]"
      aria-label="Formstead continuous 3D architectural journey"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center bg-[#1B1E21]">
        <div
          ref={frameRef}
          className="relative h-full w-full overflow-hidden bg-[#1B1E21] will-change-transform"
          data-cursor="SCROLL"
        >
          {/* Real-Time Continuous 3D WebGL Architectural Journey */}
          <div className="absolute inset-0">
            <HeroScene3D progressRef={progressRef} />
          </div>

          {/* Subtle top & bottom gradient scrims for guaranteed readable display text & nav */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-28 z-10"
            style={{
              background: "linear-gradient(180deg, rgba(20,23,26,0.44) 0%, rgba(20,23,26,0) 100%)",
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] z-10"
            style={{
              background: "linear-gradient(180deg, rgba(20,23,26,0) 0%, rgba(20,23,26,0.68) 100%)",
            }}
            aria-hidden="true"
          />

          <ViewfinderBrackets tone="light" />

          {/* Top-left live camera telemetry */}
          <div className="absolute top-20 sm:top-24 left-6 sm:left-12 z-20 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F1EB] drop-shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#D9A86C]" aria-hidden="true" />
            <span ref={kickerRef}>{CHAPTERS[0].kicker}</span>
          </div>

          {/* Right-edge interactive chapter rail */}
          <div
            className="hidden md:flex flex-col items-end gap-2.5 absolute right-10 top-1/2 -translate-y-1/2 z-20"
            aria-label="Story chapters"
          >
            {CHAPTERS.map((ch, i) => (
              <button
                key={ch.id}
                ref={(el) => {
                  railRefs.current[i] = el;
                }}
                type="button"
                style={{ opacity: i === 0 ? 1 : 0.42 }}
                onClick={() => {
                  if (!sectionRef.current) return;
                  const max = sectionRef.current.offsetHeight - window.innerHeight;
                  window.scrollTo({
                    top: sectionRef.current.offsetTop + ch.at * max,
                    behavior: "smooth",
                  });
                }}
                className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#F4F1EB] drop-shadow-sm transition-opacity flex items-center gap-2 cursor-pointer"
              >
                <span>{ch.rail}</span>
                <span
                  ref={(el) => {
                    railLineRefs.current[i] = el;
                  }}
                  style={{
                    width: i === 0 ? "26px" : "10px",
                    backgroundColor: i === 0 ? "#D9A86C" : "rgba(244,241,235,0.4)",
                  }}
                  className="h-px transition-[width,background-color] duration-200"
                />
              </button>
            ))}
          </div>

          {/* Synchronized Editorial Typography */}
          <div className="absolute inset-x-0 bottom-12 sm:bottom-14 px-6 sm:px-12 z-20 pointer-events-none">
            {CHAPTERS.map((ch, i) => (
              <div
                key={ch.id}
                ref={(el) => {
                  textRefs.current[i] = el;
                }}
                style={{ opacity: i === 0 ? 1 : 0 }}
                className={`will-change-[opacity,transform] ${
                  i === 0 ? "relative" : "absolute inset-x-6 sm:inset-x-12 bottom-0"
                }`}
              >
                {ch.isWordmark ? (
                  <div>
                    <h1 className="font-display font-bold uppercase text-[#F4F1EB] tracking-[-0.04em] leading-[0.86] text-[clamp(2.9rem,11.8vw,10.5rem)] select-none drop-shadow-md">
                      FORMSTEAD
                    </h1>
                    <div className="mt-3 sm:mt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-[#F4F1EB]/30 pt-3">
                      <p className="font-serif italic text-[#F0C88D] text-2xl sm:text-3xl leading-none">
                        {ch.italic}
                      </p>
                      <p className="text-xs sm:text-sm text-[#F4F1EB]/90 max-w-md leading-relaxed">
                        {ch.caption}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="max-w-4xl">
                    <div className="font-display font-bold uppercase text-[#F4F1EB] tracking-[-0.03em] leading-[0.92] text-[clamp(2rem,6vw,5.2rem)] drop-shadow-md">
                      {ch.headline}
                    </div>
                    <div className="font-serif italic text-[#F0C88D] leading-[0.95] text-[clamp(2.2rem,6.2vw,5.4rem)]">
                      {ch.italic}
                    </div>
                    <p className="mt-4 text-xs sm:text-sm text-[#F4F1EB]/90 max-w-lg leading-relaxed">
                      {ch.caption}
                    </p>
                  </div>
                )}
              </div>
            ))}

            {/* Final rounded-frame call-to-action */}
            <div
              ref={ctaRef}
              style={{ opacity: 0, pointerEvents: "none" }}
              className="absolute inset-x-6 sm:inset-x-12 bottom-0 flex flex-col sm:flex-row sm:items-end justify-between gap-6"
            >
              <div>
                <div className="font-display font-bold uppercase text-[#F4F1EB] tracking-[-0.03em] leading-[0.92] text-[clamp(2rem,5.2vw,4.5rem)]">
                  PLAN IT{" "}
                  <span className="font-serif italic font-normal lowercase text-[#F0C88D]">
                    before steel hits soil.
                  </span>
                </div>
                <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[#F4F1EB]/82">
                  2D · Real-Time 3D · MEP X-Ray · 13-Category ₹ BOQ · Solar · PDF Dossier
                </p>
              </div>
              <Link
                href="/signup"
                data-cursor="OPEN"
                className="inline-flex items-center gap-2 rounded-full bg-[#F4F1EB] text-[#1B1E21] px-6 py-3 font-mono text-[11px] uppercase tracking-[0.12em] hover:bg-[#D9A86C] transition-colors shrink-0 self-start sm:self-end"
              >
                Open Concept Studio
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Live HUD Footer */}
          <div className="absolute bottom-4 left-6 sm:left-12 right-6 sm:right-12 z-20 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F1EB]/75 pointer-events-none">
            <span ref={timecodeRef} className="tabular-nums">
              TC 00:00:00:00
            </span>
            <span ref={statusRef} className="hidden sm:inline">
              SCROLL TO FLY INSIDE ↓
            </span>
          </div>

          {/* GPU Progress Hairline */}
          <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F4F1EB]/18 z-20" aria-hidden="true">
            <div
              ref={progressBarRef}
              style={{ transformOrigin: "left center", transform: "scaleX(0.02)" }}
              className="h-full w-full bg-[#D9A86C] will-change-transform"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
