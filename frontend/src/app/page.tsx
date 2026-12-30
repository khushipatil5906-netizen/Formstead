"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Minus } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { SmoothScrollProvider } from "@/components/landing/SmoothScrollProvider";
import { ArchitecturalCursor } from "@/components/landing/ArchitecturalCursor";
import { CinematicHero } from "@/components/landing/CinematicHero";
import { PlotUnitBar } from "@/components/landing/PlotUnitBar";
import { PlotToVillaSlider } from "@/components/landing/PlotToVillaSlider";
import { ShowcaseReel } from "@/components/landing/ShowcaseReel";
import { TypologyIndex } from "@/components/landing/TypologyIndex";

const MARQUEE_TERMS = [
  "GUNTHA & ACRES",
  "SETBACK VALIDATION",
  "3D MASSING",
  "MEP CLASH CHECK",
  "₹ 13-CATEGORY BOQ",
  "SOLAR & RAINWATER",
  "NBC 2016 CHECKS",
  "PDF DOSSIER",
];

const FAQS = [
  {
    q: "Are the generated 2D floor plans ready for municipal submission or construction?",
    a: "No. FORMSTEAD produces preliminary architectural concept layouts and geometric validations to test feasibility, circulation, and budgets early. Final working drawings must be stamped by a licensed architect and structural engineer.",
  },
  {
    q: "Which Indian land measurement units does FORMSTEAD support?",
    a: "Input and convert live between Square Feet (sq.ft), Square Metres (sq.m), Guntha (1,089 sq.ft), and Acres (43,560 sq.ft).",
  },
  {
    q: "How are BOQ construction costs calculated?",
    a: "Quantities derive directly from your 2D/3D room geometry, wall perimeters, openings, and selected material finishes — multiplied by configurable regional Indian market rates across Metro Tier-1, Pune / Tier-1, Tier-2, and Semi-Urban tiers.",
  },
  {
    q: "Is the Sustainability Score an official IGBC or GRIHA certification?",
    a: "No. It is a transparent, rule-based feasibility indicator estimating rainwater harvesting potential, rooftop solar offset, embodied carbon, and accessibility readiness.",
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <SmoothScrollProvider>
      <ArchitecturalCursor />
      <div className="min-h-screen flex flex-col bg-[#1B1E21]">
        <Navbar variant="hero" />

        <main>
          {/* BAND 1: Pinned Solco-style Plot → Form → Loggia → Interior scroll journey */}
          <CinematicHero />

          {/* BAND 2: Matte Architectural Charcoal Manifesto + Live Plot Unit Converter */}
          <section className="relative bg-[#1B1E21] text-[#F4F1EB] pt-16 pb-20 sm:pt-24 sm:pb-28 arch-grid-dark">
            <div className="mx-auto max-w-[1440px] px-4 sm:px-8 space-y-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                <div className="lg:col-span-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#D9A86C]">
                  01 / The Premise
                </div>
                <div className="lg:col-span-9 space-y-6">
                  <p className="font-serif text-[clamp(1.75rem,3.6vw,3.1rem)] leading-[1.18] tracking-[-0.01em] text-[#F4F1EB]">
                    Formstead is an engineering-first concept studio for Indian homeowners, architects,
                    and civil engineers — turning any raw plot into a{" "}
                    <span className="italic text-[#D9A86C]">validated plan,</span>{" "}
                    interactive 3D villa, MEP service map, and ₹ BOQ{" "}
                    <span className="italic text-[#D9A86C]">before you commit capital.</span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-6 border-t border-[#F4F1EB]/14">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9BA0A6]">
                        Land Units
                      </div>
                      <div className="mt-1 text-sm text-[#F4F1EB]">
                        Sq.ft · Sq.m · Guntha · Acres
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9BA0A6]">
                        Cost Engine
                      </div>
                      <div className="mt-1 text-sm text-[#F4F1EB] tabular-nums">
                        13-Category Geometry-Driven ₹ BOQ
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9BA0A6]">
                        Deliverable
                      </div>
                      <div className="mt-1 text-sm text-[#F4F1EB]">
                        Branded PDF Feasibility Dossier
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive USP Strip */}
              <PlotUnitBar />

              {/* Interactive Before/After Architectural Shutter */}
              <PlotToVillaSlider />
            </div>
          </section>

          {/* BAND 3: Outlined Engineering Marquee (Solco signature divider) */}
          <div
            className="relative overflow-hidden bg-[#1B1E21] border-t border-b border-[#F4F1EB]/14 py-6 sm:py-8 select-none"
            aria-hidden="true"
          >
            <div className="animate-marquee flex items-center gap-8 sm:gap-12">
              {[...MARQUEE_TERMS, ...MARQUEE_TERMS].map((term, idx) => (
                <React.Fragment key={`${term}-${idx}`}>
                  <span className="font-display font-bold uppercase text-2xl sm:text-5xl tracking-[0.04em] text-stroke-dark whitespace-nowrap">
                    {term}
                  </span>
                  <span className="text-[#D9A86C] text-sm sm:text-lg">◆</span>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Seamless atmospheric transition: Charcoal → Warm Alabaster */}
          <div className="blend-dark-to-light h-24 sm:h-32 w-full" aria-hidden="true" />

          {/* BAND 4: Warm Alabaster Interactive Module Showcase (01–04) */}
          <ShowcaseReel />

          {/* Seamless atmospheric transition: Warm Alabaster → Matte Charcoal */}
          <div className="blend-light-to-dark h-24 sm:h-32 w-full" aria-hidden="true" />

          {/* BAND 5: Matte Charcoal Residential Typology Index */}
          <TypologyIndex />

          {/* Seamless atmospheric transition: Matte Charcoal → Warm Alabaster */}
          <div className="blend-dark-to-light h-24 sm:h-32 w-full" aria-hidden="true" />

          {/* BAND 6: Warm Alabaster Comparison & FAQ */}
          <section
            id="compare"
            className="bg-[#EFECE6] text-[#1C1B19] py-16 sm:py-24"
          >
            <div className="mx-auto max-w-[1440px] px-4 sm:px-8 space-y-20">
              {/* Comparison Matrix */}
              <div>
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1B4332] mb-2">
                      04 / Why Formstead
                    </div>
                    <h2 className="font-display font-bold uppercase tracking-[-0.03em] text-[clamp(1.75rem,4vw,3rem)] leading-[0.95]">
                      SKETCHES{" "}
                      <span className="font-serif italic font-normal lowercase text-[#605D57]">
                        vs. structured feasibility.
                      </span>
                    </h2>
                  </div>
                </div>

                <div className="overflow-x-auto border-t border-[#1C1B19]/16">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#1C1B19]/16 font-mono text-[10px] uppercase tracking-[0.14em] text-[#605D57]">
                        <th className="py-4 pr-6 font-medium">Discipline</th>
                        <th className="py-4 px-6 font-medium">Disconnected Spreadsheets</th>
                        <th className="py-4 pl-6 font-medium text-[#1B4332]">Formstead Studio</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C1B19]/12 text-xs sm:text-sm">
                      {[
                        [
                          "2D Layout & Setbacks",
                          "Manual drafting prone to setback & overlap errors",
                          "Interactive SVG synced with live overlap & NBC validation",
                        ],
                        [
                          "3D Spatial Study",
                          "Static renders disconnected from plan edits",
                          "Real-time PBR 3D studio with cutaway, explode & sun path",
                        ],
                        [
                          "MEP Coordination",
                          "Discovered only after masonry begins on site",
                          "Preliminary electrical, water & SWR overlay with clash checks",
                        ],
                        [
                          "BOQ Costing (₹)",
                          "Generic per-sq.ft thumb rules",
                          "13-category geometry-driven ₹ BOQ + regional rates + CSV",
                        ],
                        [
                          "Client Deliverable",
                          "Scattered PDFs, CAD files & WhatsApp quotes",
                          "One-click branded architectural feasibility dossier",
                        ],
                      ].map(([disc, oldWay, newWay]) => (
                        <tr key={disc}>
                          <td className="py-5 pr-6 font-medium text-[#1C1B19] whitespace-nowrap">{disc}</td>
                          <td className="py-5 px-6 text-[#605D57]">{oldWay}</td>
                          <td className="py-5 pl-6 text-[#1B4332] font-medium">{newWay}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Minimal Editorial FAQ */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                <div className="lg:col-span-4">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1B4332] mb-2">
                    05 / Scope &amp; Clarity
                  </div>
                  <h3 className="font-display font-bold uppercase text-2xl sm:text-3xl tracking-[-0.02em] leading-[0.95]">
                    COMMON{" "}
                    <span className="font-serif italic font-normal lowercase text-[#605D57]">
                      questions.
                    </span>
                  </h3>
                  <p className="mt-4 text-xs text-[#605D57] leading-relaxed">
                    Honest boundaries: Formstead accelerates concept &amp; feasibility decisions before
                    you engage licensed structural and municipal stamping.
                  </p>
                </div>

                <div className="lg:col-span-8 border-t border-[#1C1B19]/16">
                  {FAQS.map((f, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div key={f.q} className="border-b border-[#1C1B19]/14">
                        <button
                          type="button"
                          onClick={() => setOpenFaq(isOpen ? null : idx)}
                          aria-expanded={isOpen}
                          className="w-full flex items-center justify-between gap-4 py-5 text-left text-sm sm:text-base font-medium text-[#1C1B19] cursor-pointer hover:text-[#1B4332] transition-colors"
                        >
                          <span>{f.q}</span>
                          {isOpen ? (
                            <Minus className="h-4 w-4 shrink-0 text-[#1B4332]" aria-hidden="true" />
                          ) : (
                            <Plus className="h-4 w-4 shrink-0 text-[#605D57]" aria-hidden="true" />
                          )}
                        </button>
                        {isOpen && (
                          <div className="pb-6 pr-8 text-sm text-[#605D57] leading-relaxed">
                            {f.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Seamless atmospheric transition: Warm Alabaster → Dusk Slate Blue */}
          <div className="blend-light-to-dusk h-24 sm:h-32 w-full" aria-hidden="true" />

          {/* BAND 7: Dusk Slate Blue Finale (Solco closing band with architectural elevation plate) */}
          <section className="relative bg-[#4F6F92] text-[#F6F4EF] py-20 sm:py-28 overflow-hidden">
            <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                <div className="lg:col-span-7 space-y-6">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#F0DEC4]">
                    06 / Ready to Plan
                  </div>
                  <h2 className="font-display font-bold uppercase tracking-[-0.03em] leading-[0.9] text-[clamp(2.4rem,6vw,5.2rem)]">
                    BUILT FOR INDIA,
                    <br />
                    <span className="font-serif italic font-normal lowercase text-[#F0DEC4]">
                      before you build.
                    </span>
                  </h2>
                  <p className="text-sm sm:text-base text-[#D7E2EE] max-w-lg leading-relaxed">
                    Regional Indian cost calibrations across Pune, Bengaluru, Hyderabad, Mumbai,
                    Tier-2, and Semi-Urban markets. Create your first project brief in under two minutes.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Link
                      href="/signup"
                      className="inline-flex items-center gap-2 rounded-full bg-[#F6F4EF] text-[#1B1E21] px-6 py-3 font-mono text-[11px] uppercase tracking-[0.12em] hover:bg-[#F0DEC4] transition-colors"
                    >
                      Start Your Project
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/login"
                      className="inline-flex items-center rounded-full border border-[#F6F4EF]/45 px-6 py-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[#F6F4EF] hover:bg-[#F6F4EF]/12 transition-colors"
                    >
                      Log In to Studio
                    </Link>
                  </div>
                </div>

                {/* Crisp Museum-Grade Elevation Drawing Card */}
                <div className="lg:col-span-5">
                  <div className="bg-[#F7F5F0] p-4 sm:p-6 border border-[#F6F4EF]/30">
                    <img
                      src="/assets/hero/elevation-plate.webp"
                      alt="Minimalist architectural front elevation drawing of a contemporary Indian G+1 cantilevered villa"
                      className="w-full h-auto object-contain"
                    />
                    <div className="mt-4 pt-3 border-t border-[#1C1B19]/12 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#605D57]">
                      <span>FIG. 01 · FRONT ELEVATION</span>
                      <span>G+1 · SCALE 1:100</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* Refined Minimal Footer */}
        <footer className="bg-[#1B1E21] text-[#9BA0A6] border-t border-[#F4F1EB]/12 py-10">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <div className="font-display text-sm font-bold uppercase tracking-[0.06em] text-[#F4F1EB]">
                FORMSTEAD
              </div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em]">
                Pune · Bengaluru · Hyderabad · Mumbai · Preliminary Feasibility Studio
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-6 font-mono text-[10px] uppercase tracking-[0.14em]">
              <a href="mailto:studio@formstead.in" className="hover:text-[#D9A86C] transition-colors">
                studio@formstead.in
              </a>
              <Link href="/login" className="hover:text-[#F4F1EB] transition-colors">
                Log in
              </Link>
              <Link href="/signup" className="hover:text-[#F4F1EB] transition-colors">
                Create Account
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </SmoothScrollProvider>
  );
}
