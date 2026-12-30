"use client";

import React from "react";
import { Accessibility, CheckCircle2, Droplets, Leaf, RefreshCw, Sun, XCircle } from "lucide-react";
import type { SustainabilityData } from "@/lib/types";
import { Button, Card } from "@/components/ui/Primitives";

interface Props {
  sustainability: SustainabilityData;
  onRecalculate: () => Promise<void>;
  busy?: boolean;
}

export function SustainabilityPanel({ sustainability, onRecalculate, busy = false }: Props) {
  const { water, energy, environment, accessibility, recommendations } = sustainability;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-[#D9A86C] bg-[#1B1E21] text-[#F4F1EB] px-4 py-3 text-xs">
        <span className="leading-relaxed">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#D9A86C] mr-2">
            Preliminary Indicator
          </span>
          {sustainability.disclaimer}
        </span>
        <Button size="sm" variant="cream" onClick={onRecalculate} disabled={busy}>
          <RefreshCw className="h-3 w-3" aria-hidden="true" /> Recalculate
        </Button>
      </div>

      {/* Overall Score & Pillar Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-6 flex flex-col justify-between bg-[#1B1E21] text-[#F4F1EB] border border-[#1B1E21]">
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#D9A86C]">
            Composite Score
          </div>
          <div className="font-display text-4xl font-bold tabular-nums mt-3">
            {sustainability.overall_score}
            <span className="font-mono text-sm font-normal text-[#9BA0A6] ml-1">/ 100</span>
          </div>
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#9BA0A6] mt-3">
            Concept Feasibility Rating
          </div>
        </div>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#4F6F92]">
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="h-3.5 w-3.5" aria-hidden="true" /> Water
            </span>
            <span className="tabular-nums font-semibold">{water.score}/100</span>
          </div>
          <div className="text-xs text-[#605D57] space-y-1.5 tabular-nums">
            <div className="flex justify-between">
              <span>Daily ({water.occupants_estimated} occ.)</span>
              <strong className="text-[#1C1B19] font-mono">
                {water.daily_consumption_liters.toLocaleString("en-IN")} L
              </strong>
            </div>
            <div className="flex justify-between">
              <span>Rainwater / yr</span>
              <strong className="text-[#1C1B19] font-mono">
                {water.rainwater_harvesting_potential_liters.toLocaleString("en-IN")} L
              </strong>
            </div>
            <div className="flex justify-between">
              <span>Sump Rec.</span>
              <strong className="text-[#1C1B19] font-mono">
                {water.recommended_storage_liters.toLocaleString("en-IN")} L
              </strong>
            </div>
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#A36A1F]">
            <span className="inline-flex items-center gap-1.5">
              <Sun className="h-3.5 w-3.5" aria-hidden="true" /> Energy &amp; Solar
            </span>
            <span className="tabular-nums font-semibold">{energy.score}/100</span>
          </div>
          <div className="text-xs text-[#605D57] space-y-1.5 tabular-nums">
            <div className="flex justify-between">
              <span>Est. Monthly</span>
              <strong className="text-[#1C1B19] font-mono">{energy.estimated_monthly_kwh} kWh</strong>
            </div>
            <div className="flex justify-between">
              <span>Rooftop Solar</span>
              <strong className="text-[#1C1B19] font-mono">{energy.rooftop_solar_capacity_kw} kW</strong>
            </div>
            <div className="flex justify-between">
              <span>Solar Offset</span>
              <strong className="text-[#1B4332] font-mono">{energy.solar_offset_pct}%</strong>
            </div>
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#1B4332]">
            <span className="inline-flex items-center gap-1.5">
              <Leaf className="h-3.5 w-3.5" aria-hidden="true" /> Embodied Carbon
            </span>
            <span className="tabular-nums font-semibold">{environment.score}/100</span>
          </div>
          <div className="text-xs text-[#605D57] space-y-1.5 tabular-nums">
            <div className="flex justify-between">
              <span>Total Indicative</span>
              <strong className="text-[#1C1B19] font-mono">
                {environment.embodied_carbon_tons_co2e} tCO2e
              </strong>
            </div>
            <div className="flex justify-between">
              <span>Carbon Factor</span>
              <strong className="text-[#1C1B19] font-mono">{environment.material_carbon_factor}x</strong>
            </div>
            <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#605D57] pt-1">
              Lower factor = greener finishes
            </div>
          </div>
        </Card>
      </div>

      {/* Accessibility & Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#1C1B19]/12 pb-3">
            <h3 className="font-display text-sm uppercase font-semibold text-[#1C1B19] inline-flex items-center gap-2">
              <Accessibility className="h-4 w-4 text-[#4F6F92]" aria-hidden="true" /> Accessibility
            </h3>
            <span className="font-mono text-xs font-semibold text-[#4F6F92] tabular-nums">
              {accessibility.score}%
            </span>
          </div>
          <div className="divide-y divide-[#1C1B19]/10">
            {accessibility.checks.map((c) => (
              <div key={c.item} className="flex items-center justify-between py-2.5 text-xs">
                <span className="text-[#1C1B19]">{c.item}</span>
                {c.passed ? (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#1B4332]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Ready
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#A36A1F]">
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" /> Review
                  </span>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="border-b border-[#1C1B19]/12 pb-3">
            <h3 className="font-display text-sm uppercase font-semibold text-[#1C1B19]">
              Actionable Recommendations
            </h3>
          </div>
          <ul className="space-y-3 text-xs text-[#605D57] leading-relaxed">
            {recommendations.map((rec, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="font-mono text-[10px] text-[#1B4332] shrink-0 mt-0.5">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
