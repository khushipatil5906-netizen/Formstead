"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const TYPOLOGIES = [
  {
    id: "01",
    preset: "bungalow",
    name: "3BHK Bungalow",
    plot: "3.0 Guntha · 3,267 sq.ft",
    builtUp: "1,780 sq.ft (G)",
    estimate: "₹38L – ₹46L",
    solar: "4.5 kW Solar",
    image: "/assets/typologies/bungalow.webp",
    alt: "Single-storey contemporary 3BHK Indian bungalow with warm lime plaster and teak verandah",
  },
  {
    id: "02",
    preset: "courtyard-villa",
    name: "Courtyard Villa",
    plot: "5.0 Guntha · 5,445 sq.ft",
    builtUp: "2,850 sq.ft (G+1)",
    estimate: "₹58L – ₹74L",
    solar: "6.8 kW Solar",
    image: "/assets/hero/hero-03-loggia.webp",
    alt: "Cantilevered travertine courtyard villa at dusk",
  },
  {
    id: "03",
    preset: "joint-family",
    name: "Joint Family Home",
    plot: "8.0 Guntha · 8,712 sq.ft",
    builtUp: "4,620 sq.ft (G+2)",
    estimate: "₹98L – ₹1.24 Cr",
    solar: "10.0 kW Solar",
    image: "/assets/typologies/joint-family.webp",
    alt: "G+2 contemporary joint-family Indian corner house at dusk",
  },
  {
    id: "04",
    preset: "farmhouse",
    name: "Farmhouse Pavilion",
    plot: "0.5 Acre · 21,780 sq.ft",
    builtUp: "3,400 sq.ft (G)",
    estimate: "₹82L – ₹1.05 Cr",
    solar: "8.2 kW Solar",
    image: "/assets/typologies/farmhouse.webp",
    alt: "Minimalist sandstone Deccan farmhouse pavilion beside lap pool at golden hour",
  },
] as const;

export function TypologyIndex() {
  const [hovered, setHovered] = useState(1);
  const active = TYPOLOGIES[hovered];

  return (
    <section
      id="typologies"
      className="relative bg-[#1B1E21] text-[#F4F1EB] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        {/* Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#D9A86C] mb-3">
              03 / Residential Typologies
            </div>
            <h2 className="font-display font-bold uppercase tracking-[-0.03em] leading-[0.9] text-[clamp(2rem,5vw,4.2rem)]">
              EVERY PLOT,{" "}
              <span className="font-serif italic font-normal lowercase text-[#D9A86C]">
                feasible.
              </span>
            </h2>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9BA0A6] max-w-xs leading-relaxed">
            Indicative Pune / Tier-1 ranges. Select a typology to launch a concept studio brief.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Hairline Interactive Rows */}
          <div className="lg:col-span-8 border-t border-[#F4F1EB]/14">
            {TYPOLOGIES.map((t, idx) => {
              const isAct = idx === hovered;
              return (
                <Link
                  key={t.id}
                  href={`/projects/new?typology=${t.preset}`}
                  onMouseEnter={() => setHovered(idx)}
                  onFocus={() => setHovered(idx)}
                  data-cursor="OPEN"
                  className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-6 sm:py-7 border-b border-[#F4F1EB]/14 transition-colors px-2 -mx-2 ${
                    isAct ? "bg-[#F4F1EB]/[0.04]" : "hover:bg-[#F4F1EB]/[0.03]"
                  }`}
                >
                  <div className="flex items-baseline gap-4 min-w-0">
                    <span
                      className={`font-mono text-[11px] shrink-0 transition-colors ${
                        isAct ? "text-[#D9A86C]" : "text-[#9BA0A6]"
                      }`}
                    >
                      {t.id}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={`font-display uppercase font-bold tracking-[-0.02em] text-xl sm:text-3xl transition-colors truncate ${
                          isAct ? "text-[#F4F1EB]" : "text-[#F4F1EB]/55 group-hover:text-[#F4F1EB]"
                        }`}
                      >
                        {t.name}
                      </div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9BA0A6] mt-1">
                        {t.plot} · {t.builtUp}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 shrink-0 pl-8 sm:pl-0">
                    <div className="text-left sm:text-right">
                      <div className="font-mono text-xs sm:text-sm text-[#D9A86C] tabular-nums">
                        {t.estimate}
                      </div>
                      <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#9BA0A6]">
                        {t.solar}
                      </div>
                    </div>
                    <ArrowRight
                      className={`h-4 w-4 transition-transform ${
                        isAct ? "translate-x-1 text-[#D9A86C]" : "text-[#9BA0A6]"
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Sticky Architectural Preview Plate */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#F4F1EB]/14 bg-[#24282C]">
              <img
                key={active.id}
                src={active.image}
                alt={active.alt}
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
              />
              <div className="absolute bottom-3 left-3 bg-[#1B1E21]/82 backdrop-blur-sm border border-[#F4F1EB]/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#F4F1EB]">
                {active.id} · {active.name}
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[#F4F1EB]/14 pt-4 font-mono text-[10px]">
              <div>
                <div className="text-[#9BA0A6] uppercase tracking-[0.12em]">Built-Up</div>
                <div className="text-[#F4F1EB] mt-0.5 tabular-nums">{active.builtUp}</div>
              </div>
              <div>
                <div className="text-[#9BA0A6] uppercase tracking-[0.12em]">Est. Range</div>
                <div className="text-[#D9A86C] mt-0.5 tabular-nums">{active.estimate}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
