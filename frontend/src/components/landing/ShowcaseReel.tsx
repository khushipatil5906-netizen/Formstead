"use client";

import React, { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

const PLATES = [
  {
    num: "01",
    eyebrow: "GEOMETRY & SETBACK ENGINE",
    title: "THE PLAN",
    italic: "validated before drafting.",
    image: "/assets/showcase/06-validated-2d-plan.webp",
    alt: "Formstead validated 2D architectural floor plan with room dimensions",
    metricLabel: "Checks",
    metricValue: "Overlaps · Setbacks · NBC Mins",
    desc: "Rule-based layout engine generates editable rooms directly inside your setback envelope — flagging overlaps, narrow corridors, and daylight gaps in real time.",
  },
  {
    num: "02",
    eyebrow: "EXPLODED ANATOMY & 3D MASSING",
    title: "THE MODEL",
    italic: "layer by layer.",
    image: "/assets/showcase/11-exploded-view.webp",
    alt: "Exploded 3D architectural massing study showing slabs, walls, and site grid",
    metricLabel: "Controls",
    metricValue: "Explode · Cutaway · Sun Angle",
    desc: "Inspect slabs, walls, glazing, roof canopies, and MEP cores with PBR travertine, concrete, and teak maps — plus live clipping planes and twilight lighting.",
  },
  {
    num: "03",
    eyebrow: "MEP SERVICES & INTERIOR CUTAWAY",
    title: "THE SERVICES",
    italic: "routed with zero guesswork.",
    image: "/assets/showcase/10-3d-cutaway.webp",
    alt: "3D cutaway architectural model displaying interior room connectivity",
    metricLabel: "Alerts",
    metricValue: "Wet-Zone Electrical Proximity",
    desc: "Preliminary 3-phase electrical circuits, water supply (UGT/OHT), and SWR drainage lines mapped over your plan with automated clash warnings.",
  },
  {
    num: "04",
    eyebrow: "13-CATEGORY ₹ BOQ & SUSTAINABILITY",
    title: "THE DOSSIER",
    italic: "ready for review.",
    image: "/assets/showcase/08-3d-exterior.webp",
    alt: "Dual-view 3D villa visualization for cost and feasibility dossier",
    metricLabel: "Outputs",
    metricValue: "CSV Schedule · Branded PDF",
    desc: "Every finish swap updates quantities, regional Indian construction rates in ₹, rainwater harvesting, rooftop solar offset, embodied carbon, and your downloadable PDF dossier.",
  },
] as const;

export function ShowcaseReel() {
  const [active, setActive] = useState(0);
  const current = PLATES[active];

  return (
    <section
      id="modules"
      className="relative bg-[#EFECE6] text-[#1C1B19] py-16 sm:py-24 overflow-hidden"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-12 border-b border-[#1C1B19]/14">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1B4332] mb-3">
              02 / Platform Architecture
            </div>
            <h2 className="font-display font-bold uppercase tracking-[-0.03em] leading-[0.92] text-[clamp(2rem,4.8vw,4rem)]">
              FOUR MODULES,
              <br />
              <span className="font-serif italic font-normal lowercase text-[#605D57]">
                one connected model.
              </span>
            </h2>
          </div>

          <p className="text-sm text-[#605D57] max-w-md leading-relaxed">
            Edit a wall in 2D or swap teak for vitrified tile — your 3D villa, MEP routing,
            ₹ BOQ, and sustainability scorecard stay synchronized in a single studio.
          </p>
        </div>

        {/* Selector Rail (Solco-inspired chapter pills) */}
        <div
          className="grid grid-cols-2 lg:grid-cols-4 border-b border-[#1C1B19]/14"
          role="tablist"
          aria-label="Platform modules"
        >
          {PLATES.map((p, idx) => {
            const isSel = idx === active;
            return (
              <button
                key={p.num}
                type="button"
                role="tab"
                aria-selected={isSel}
                onClick={() => setActive(idx)}
                className={`group flex items-center justify-between gap-2 px-4 py-5 text-left border-r last:border-r-0 border-[#1C1B19]/10 transition-colors cursor-pointer ${
                  isSel ? "bg-[#F7F5F0]" : "hover:bg-[#F7F5F0]/60"
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`font-mono text-[10px] tracking-[0.12em] ${
                      isSel ? "text-[#1B4332]" : "text-[#605D57]"
                    }`}
                  >
                    {p.num}
                  </div>
                  <div className="font-display text-xs sm:text-sm font-semibold uppercase tracking-[0.02em] truncate mt-0.5">
                    {p.title}
                  </div>
                </div>
                <span
                  className={`h-2 w-2 rounded-full shrink-0 transition-colors ${
                    isSel ? "bg-[#1B4332]" : "bg-[#1C1B19]/15 group-hover:bg-[#1B4332]/45"
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {/* Featured Editorial Plate */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pt-12 items-center">
          <div className="lg:col-span-7 relative">
            <div className="relative aspect-[16/10] w-full overflow-hidden border border-[#1C1B19]/14 bg-[#F7F5F0]">
              <img
                key={current.num}
                src={current.image}
                alt={current.alt}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#605D57]">
              <span>{current.eyebrow}</span>
              <span className="tabular-nums">PLATE {current.num} / 04</span>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div>
              {/* Signature Giant Outlined Display Numeral */}
              <div
                className="font-display font-bold text-[clamp(4.5rem,9vw,7.5rem)] leading-[0.82] text-stroke-light select-none"
                aria-hidden="true"
              >
                {current.num}
              </div>
              <h3 className="mt-4 font-display text-2xl sm:text-3xl font-bold uppercase tracking-[-0.02em]">
                {current.title}
              </h3>
              <div className="font-serif italic text-2xl sm:text-3xl text-[#1B4332] leading-tight">
                {current.italic}
              </div>
              <p className="mt-5 text-sm text-[#605D57] leading-relaxed">
                {current.desc}
              </p>
            </div>

            <div className="border-t border-b border-[#1C1B19]/14 py-4 flex items-center justify-between gap-4">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#605D57]">
                {current.metricLabel}
              </span>
              <span className="font-mono text-xs text-[#1C1B19] text-right">
                {current.metricValue}
              </span>
            </div>

            <Link
              href="/signup"
              className="inline-flex items-center gap-2 self-start rounded-full border border-[#1C1B19] px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#1C1B19] hover:bg-[#1B4332] hover:border-[#1B4332] hover:text-[#F4F1EB] transition-colors"
            >
              Try Inside Studio
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
