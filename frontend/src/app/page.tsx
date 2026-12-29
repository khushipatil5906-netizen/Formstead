"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Box,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Compass,
  Layers,
  Leaf,
  Ruler,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Button, Card } from "@/components/ui/Primitives";

const HERO_TABS = [
  { id: "plan", label: "2D Floor Plan", icon: Ruler },
  { id: "3d", label: "3D Massing", icon: Box },
  { id: "boq", label: "BOQ & Cost", icon: Calculator },
  { id: "mep", label: "MEP Services", icon: Zap },
  { id: "sust", label: "Sustainability", icon: Leaf },
] as const;

const WORKFLOW_STEPS = [
  { step: "01", title: "Define Requirements", desc: "Enter plot dimensions in sq.ft, sq.m, Guntha, or Acres, setbacks, orientation, and room counts." },
  { step: "02", title: "Generate & Validate 2D Plan", desc: "Rule-based layout engine generates rooms and validates overlaps, setbacks, and NBC minimums." },
  { step: "03", title: "Explore Interactive 3D", desc: "Inspect your villa in real-time Three.js 3D with Daylight/Evening modes and material swaps." },
  { step: "04", title: "Plan MEP Services", desc: "Overlay preliminary electrical, water supply, and drainage routing with wet-zone clash checks." },
  { step: "05", title: "Estimate BOQ & Cost", desc: "Review a 13-category Bill of Quantities in ₹ with regional Indian rates and editable line items." },
  { step: "06", title: "Assess & Export Report", desc: "Evaluate water, solar, and embodied carbon, then download a complete PDF feasibility report." },
];

const FAQS = [
  {
    q: "Are the generated 2D floor plans ready for municipal submission or construction?",
    a: "No. FORMSTEAD generates preliminary architectural concept layouts and geometric validations to test feasibility, circulation, and budgets early. Final working drawings must be stamped by a licensed architect and structural engineer.",
  },
  {
    q: "Which Indian land measurement units does FORMSTEAD support?",
    a: "You can input and convert between Square Feet (sq.ft), Square Metres (sq.m), Guntha (1,089 sq.ft), and Acres (43,560 sq.ft).",
  },
  {
    q: "How are BOQ construction costs calculated?",
    a: "Quantities are derived directly from your 2D/3D room geometry, wall perimeters, openings, and selected material finishes, multiplied by configurable regional Indian market rates.",
  },
  {
    q: "Is the Sustainability Score an official IGBC or GRIHA certification?",
    a: "No. It is a transparent, rule-based feasibility indicator estimating rainwater harvesting potential, rooftop solar offset, embodied carbon, and accessibility readiness.",
  },
];

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState<(typeof HERO_TABS)[number]["id"]>("plan");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9F7]">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#E2E6E1] arch-grid-bg">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#C9D6CC] bg-white px-3 py-1 text-xs font-medium text-[#143D2B]">
                <Compass className="h-3.5 w-3.5 text-[#1F7A52]" />
                Indian Residential Concept &amp; Feasibility Studio
              </div>

              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#111827] leading-[1.12]">
                Design Smarter. Build Better.{" "}
                <span className="text-[#143D2B]">Before You Build.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#4B5563] leading-relaxed max-w-xl">
                From your first residential requirement to a validated architectural concept,
                estimated construction cost, and sustainability assessment — plan your home with confidence.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/signup">
                  <Button size="lg" variant="primary">
                    Start Your Project
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <a href="#platform">
                  <Button size="lg" variant="outline">
                    Explore Platform
                  </Button>
                </a>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#E2E6E1] max-w-lg">
                <div>
                  <div className="text-xs text-[#5B6470]">Land Units</div>
                  <div className="text-sm font-semibold text-[#111827]">Sq.ft · Guntha · Acres</div>
                </div>
                <div>
                  <div className="text-xs text-[#5B6470]">Cost Engine</div>
                  <div className="text-sm font-semibold text-[#111827]">13-Category ₹ BOQ</div>
                </div>
                <div>
                  <div className="text-xs text-[#5B6470]">Deliverable</div>
                  <div className="text-sm font-semibold text-[#111827]">PDF Feasibility Report</div>
                </div>
              </div>
            </div>

            {/* INTERACTIVE HERO ARCHITECTURAL PREVIEW */}
            <div className="lg:col-span-6">
              <Card className="overflow-hidden border-[#D4DCD5] shadow-md">
                <div className="flex items-center justify-between border-b border-[#E2E6E1] bg-[#F3F5F2] px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#143D2B]" />
                    <span className="text-xs font-medium text-[#111827]">
                      Preview: Contemporary Indian Villa · 5 Guntha · G+1
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-[#1F7A52]">CONCEPT STUDIO</span>
                </div>

                <div className="flex flex-wrap gap-1 border-b border-[#E2E6E1] bg-white px-3 py-2">
                  {HERO_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? "bg-[#143D2B] text-white"
                            : "text-[#4B5563] hover:bg-[#F3F5F2]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="p-5 bg-[#FAFBF9] min-h-[300px] flex flex-col justify-between">
                  {activeTab === "plan" && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                      <svg viewBox="0 0 420 220" className="w-full h-52 border border-[#D4DCD5] bg-white rounded">
                        {/* Setback dashed */}
                        <rect x="20" y="16" width="380" height="188" fill="none" stroke="#1F7A52" strokeDasharray="4 4" strokeWidth="1" />
                        {/* Rooms */}
                        <rect x="40" y="28" width="110" height="65" fill="#E5E7EB" stroke="#143D2B" strokeWidth="1.5" />
                        <text x="95" y="62" textAnchor="middle" fontSize="10" fill="#111827">Parking (12x14)</text>
                        <rect x="150" y="28" width="230" height="65" fill="#E8F2EC" stroke="#143D2B" strokeWidth="1.5" />
                        <text x="265" y="62" textAnchor="middle" fontSize="10" fill="#111827">Living Room (22x14)</text>
                        <rect x="40" y="93" width="80" height="60" fill="#FDE68A" stroke="#143D2B" strokeWidth="1.5" />
                        <text x="80" y="125" textAnchor="middle" fontSize="9" fill="#111827">Staircase</text>
                        <rect x="120" y="93" width="140" height="60" fill="#EEF4F8" stroke="#143D2B" strokeWidth="1.5" />
                        <text x="190" y="125" textAnchor="middle" fontSize="10" fill="#111827">Dining Area</text>
                        <rect x="260" y="93" width="120" height="60" fill="#FDF3E7" stroke="#143D2B" strokeWidth="1.5" />
                        <text x="320" y="125" textAnchor="middle" fontSize="10" fill="#111827">Kitchen + Utility</text>
                        <rect x="40" y="153" width="260" height="42" fill="#F3F4F6" stroke="#143D2B" strokeWidth="1.5" />
                        <text x="170" y="177" textAnchor="middle" fontSize="10" fill="#111827">Guest Bedroom (16x11)</text>
                        <rect x="300" y="153" width="80" height="42" fill="#E0F2FE" stroke="#143D2B" strokeWidth="1.5" />
                        <text x="340" y="177" textAnchor="middle" fontSize="9" fill="#111827">Bath</text>
                      </svg>
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 text-[#14532D] font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Geometry Validated · Zero Overlaps · Setbacks Clear
                        </span>
                        <span className="font-mono text-[#5B6470]">2,480 sq.ft</span>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === "3d" && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                      <svg viewBox="0 0 420 220" className="w-full h-52 border border-[#D4DCD5] bg-gradient-to-b from-[#EDF2F7] to-[#F8F9F7] rounded">
                        {/* Contemporary Indian Villa Isometric Illustration */}
                        <polygon points="80,155 210,195 340,155 210,115" fill="#D5DDD6" stroke="#143D2B" strokeWidth="1" />
                        {/* Ground floor */}
                        <polygon points="100,145 210,180 210,130 100,95" fill="#F1EFE9" stroke="#143D2B" strokeWidth="1.2" />
                        <polygon points="210,180 320,145 320,95 210,130" fill="#DCE2DB" stroke="#143D2B" strokeWidth="1.2" />
                        {/* First floor overhang */}
                        <polygon points="110,95 210,127 210,80 110,48" fill="#FFFFFF" stroke="#143D2B" strokeWidth="1.2" />
                        <polygon points="210,127 310,95 310,48 210,80" fill="#E6EBE7" stroke="#143D2B" strokeWidth="1.2" />
                        {/* Roof slab */}
                        <polygon points="104,48 210,16 316,48 210,80" fill="#143D2B" opacity="0.9" />
                        {/* Glazing */}
                        <polygon points="130,105 185,123 185,155 130,137" fill="#3B6E8C" opacity="0.7" />
                        <polygon points="230,98 285,80 285,105 230,123" fill="#3B6E8C" opacity="0.7" />
                      </svg>
                      <div className="flex items-center justify-between text-xs text-[#4B5563]">
                        <span>Interactive Three.js 3D Studio · Daylight &amp; Evening Modes</span>
                        <span className="font-mono text-[#143D2B]">Orbit · Floor Slice</span>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === "boq" && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2.5">
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="rounded border border-[#E2E6E1] bg-white p-3">
                          <div className="text-[11px] text-[#5B6470]">Civil Structure</div>
                          <div className="text-sm font-semibold text-[#111827]">₹31.40 L</div>
                        </div>
                        <div className="rounded border border-[#E2E6E1] bg-white p-3">
                          <div className="text-[11px] text-[#5B6470]">MEP Services</div>
                          <div className="text-sm font-semibold text-[#111827]">₹7.85 L</div>
                        </div>
                        <div className="rounded border border-[#E2E6E1] bg-white p-3">
                          <div className="text-[11px] text-[#5B6470]">Finishes &amp; Joinery</div>
                          <div className="text-sm font-semibold text-[#111827]">₹14.20 L</div>
                        </div>
                      </div>
                      <div className="rounded border border-[#E2E6E1] bg-white p-3 text-xs space-y-1.5">
                        <div className="flex justify-between"><span>RCC Structure (M25 / Fe550D)</span><span className="font-mono">₹16,98,800</span></div>
                        <div className="flex justify-between"><span>Double-Charged Vitrified Flooring</span><span className="font-mono">₹3,19,400</span></div>
                        <div className="flex justify-between"><span>UPVC Double-Glazed Windows</span><span className="font-mono">₹2,07,360</span></div>
                        <div className="flex justify-between border-t border-[#E2E6E1] pt-1.5 font-semibold text-[#143D2B]">
                          <span>Indicative Overall Estimate (incl. 7% contingency)</span>
                          <span className="font-mono">₹57.19 Lakhs</span>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === "mep" && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                      <div className="grid grid-cols-3 gap-2.5 text-xs">
                        <div className="rounded border border-[#FECACA] bg-[#FEF2F2] p-3">
                          <div className="font-semibold text-[#991B1B]">Electrical</div>
                          <div className="text-[#4B5563] mt-1">3-Phase DB, lighting, fan &amp; 16A circuits</div>
                        </div>
                        <div className="rounded border border-[#BFDBFE] bg-[#EFF6FF] p-3">
                          <div className="font-semibold text-[#1E40AF]">Water Supply</div>
                          <div className="text-[#4B5563] mt-1">8,000 L UGT, OHT &amp; wet-zone lines</div>
                        </div>
                        <div className="rounded border border-[#A7F3D0] bg-[#ECFDF5] p-3">
                          <div className="font-semibold text-[#14532D]">Drainage</div>
                          <div className="text-[#4B5563] mt-1">SWR traps, inspection chambers &amp; outlet</div>
                        </div>
                      </div>
                      <div className="rounded border border-[#E2E6E1] bg-white p-3 text-xs text-[#4B5563]">
                        Automated proximity check flags switchboards or sockets placed within 2.5 ft of wet-zone plumbing points.
                      </div>
                    </motion.div>
                  )}

                  {activeTab === "sust" && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div className="rounded border border-[#E2E6E1] bg-white p-3">
                          <div className="text-[#5B6470]">Rainwater Harvesting Potential</div>
                          <div className="text-base font-semibold text-[#143D2B]">78,400 L / year</div>
                        </div>
                        <div className="rounded border border-[#E2E6E1] bg-white p-3">
                          <div className="text-[#5B6470]">Rooftop Solar Potential</div>
                          <div className="text-base font-semibold text-[#1F7A52]">6.8 kW (~82% offset)</div>
                        </div>
                        <div className="rounded border border-[#E2E6E1] bg-white p-3">
                          <div className="text-[#5B6470]">Indicative Embodied Carbon</div>
                          <div className="text-base font-semibold text-[#111827]">96.4 tCO2e</div>
                        </div>
                        <div className="rounded border border-[#E2E6E1] bg-white p-3">
                          <div className="text-[#5B6470]">Composite Score (Preliminary)</div>
                          <div className="text-base font-semibold text-[#3B6E8C]">79 / 100</div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* FIVE CORE CAPABILITIES */}
      <section id="platform" className="mx-auto max-w-[1440px] px-4 sm:px-6 py-16">
        <div className="max-w-2xl mb-10">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#1F7A52]">Platform Capabilities</div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#111827] mt-1">
            Five Integrated Engineering &amp; Design Modules
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { icon: Ruler, title: "Plan", sub: "Intelligent 2D Floor Plans", desc: "Rule-based spatial layout with setback, overlap, and NBC dimension validation." },
            { icon: Box, title: "Visualize", sub: "Interactive 3D Architecture", desc: "Live Three.js 3D massing with floor slicing, daylight/evening modes, and materials." },
            { icon: Calculator, title: "Estimate", sub: "Quantities & Cost (BOQ)", desc: "13-category Bill of Quantities in ₹ with regional rates and CSV export." },
            { icon: Leaf, title: "Assess", sub: "Sustainability & Impact", desc: "Water balance, rooftop solar potential, embodied carbon, and accessibility checks." },
            { icon: Zap, title: "Plan Services", sub: "Electrical, Water & Drainage", desc: "Color-coded MEP routing overlays with automated wet-zone clash alerts." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-5 flex flex-col gap-3 hover:border-[#143D2B]/40 transition-colors">
                <div className="h-9 w-9 rounded-md bg-[#EEF3EF] text-[#143D2B] flex items-center justify-center">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#1F7A52]">{item.title}</div>
                  <h3 className="text-sm font-semibold text-[#111827] mt-0.5">{item.sub}</h3>
                </div>
                <p className="text-xs text-[#4B5563] leading-relaxed">{item.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* SIX-STEP WORKFLOW */}
      <section className="border-y border-[#E2E6E1] bg-white py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#1F7A52]">End-to-End Workflow</div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#111827] mt-1">
              Six Steps from Plot Brief to Feasibility Report
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {WORKFLOW_STEPS.map((s) => (
              <div key={s.step} className="rounded-lg border border-[#E2E6E1] bg-[#FAFBF9] p-5">
                <span className="font-mono text-xs font-semibold text-[#3B6E8C]">STEP {s.step}</span>
                <h3 className="text-base font-semibold text-[#111827] mt-1">{s.title}</h3>
                <p className="text-xs text-[#4B5563] mt-2 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BENEFITS & COMPARISON */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 py-16 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#143D2B]">
              <ShieldCheck className="h-4 w-4" /> FOR HOMEOWNERS
            </div>
            <h3 className="text-lg font-semibold text-[#111827]">Clarity Before You Commit Capital</h3>
            <ul className="space-y-2 text-sm text-[#4B5563]">
              <li>• Convert Guntha or Acres into exact buildable footprints with setbacks.</li>
              <li>• Walk through your 3BHK/4BHK villa in 3D before hiring a contractor.</li>
              <li>• Understand realistic ₹ civil, MEP, and finishing cost ranges upfront.</li>
            </ul>
          </Card>

          <Card className="p-6 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#3B6E8C]">
              <Layers className="h-4 w-4" /> FOR ARCHITECTS &amp; CIVIL ENGINEERS
            </div>
            <h3 className="text-lg font-semibold text-[#111827]">Rapid Concept &amp; Feasibility Sprints</h3>
            <ul className="space-y-2 text-sm text-[#4B5563]">
              <li>• Generate baseline room zoning and validate setbacks in seconds.</li>
              <li>• Demonstrate material swaps and cost impact live during client meetings.</li>
              <li>• Export structured PDF feasibility dossiers and CSV BOQ schedules.</li>
            </ul>
          </Card>
        </div>

        {/* COMPARISON TABLE */}
        <div>
          <h3 className="text-xl font-semibold text-[#111827] mb-4">Traditional Early Planning vs. FORMSTEAD</h3>
          <div className="overflow-x-auto rounded-lg border border-[#E2E6E1] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F3F5F2] text-xs uppercase text-[#4B5563] border-b border-[#E2E6E1]">
                <tr>
                  <th className="px-4 py-3">Capability</th>
                  <th className="px-4 py-3">Disconnected Spreadsheets &amp; Sketches</th>
                  <th className="px-4 py-3 text-[#143D2B]">FORMSTEAD Studio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6E1] text-xs sm:text-sm">
                <tr>
                  <td className="px-4 py-3 font-medium">2D Layout &amp; Setback Checks</td>
                  <td className="px-4 py-3 text-[#5B6470]">Manual drafting, prone to setback errors</td>
                  <td className="px-4 py-3 text-[#143D2B] font-medium">Interactive SVG with live overlap &amp; setback validation</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">3D Spatial Preview</td>
                  <td className="px-4 py-3 text-[#5B6470]">Static renders disconnected from plan edits</td>
                  <td className="px-4 py-3 text-[#143D2B] font-medium">Real-time Three.js 3D synced with 2D &amp; materials</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">BOQ Costing (₹)</td>
                  <td className="px-4 py-3 text-[#5B6470]">Generic per-sq.ft thumb rules</td>
                  <td className="px-4 py-3 text-[#143D2B] font-medium">13-category geometry-driven BOQ + CSV export</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">Feasibility Dossier</td>
                  <td className="px-4 py-3 text-[#5B6470]">Scattered files across tools</td>
                  <td className="px-4 py-3 text-[#143D2B] font-medium">One-click branded PDF architectural report</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ */}
        <div className="max-w-3xl">
          <h3 className="text-xl font-semibold text-[#111827] mb-4">Frequently Asked Questions</h3>
          <div className="space-y-2.5">
            {FAQS.map((f, idx) => (
              <Card key={f.q} className="overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between px-4 py-3 text-left text-sm font-medium text-[#111827] cursor-pointer"
                >
                  <span>{f.q}</span>
                  <ChevronDown className={`h-4 w-4 text-[#5B6470] transition-transform ${openFaq === idx ? "rotate-180" : ""}`} />
                </button>
                {openFaq === idx && (
                  <div className="px-4 pb-3.5 text-xs text-[#4B5563] leading-relaxed border-t border-[#F1F3F0] pt-2.5">
                    {f.a}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mt-auto border-t border-[#E2E6E1] bg-white py-8">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5B6470]">
          <div>
            <div className="font-semibold text-[#143D2B]">FORMSTEAD – Residential Concept &amp; Feasibility Studio</div>
            <div className="mt-0.5">Designed for Indian residential planning · Pune · Bengaluru · Hyderabad · Mumbai</div>
          </div>
          <div className="flex items-center gap-5">
            <span>Contact: studio@formstead.in</span>
            <Link href="/login" className="hover:text-[#143D2B]">Log in</Link>
            <Link href="/signup" className="hover:text-[#143D2B]">Create Account</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
