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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#D4DCD5] bg-[#EEF3EF] px-4 py-2.5 text-xs text-[#143D2B]">
        <span>
          <strong>Preliminary Sustainability Indicator:</strong> {sustainability.disclaimer}
        </span>
        <Button size="sm" variant="outline" onClick={onRecalculate} disabled={busy}>
          <RefreshCw className="h-3.5 w-3.5" /> Recalculate Assessment
        </Button>
      </div>

      {/* Overall Score & Pillar Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-5 flex flex-col justify-between bg-[#143D2B] text-white border-[#143D2B]">
          <div className="text-xs uppercase tracking-wider text-[#A7F3D0]">Composite Score</div>
          <div className="text-4xl font-semibold mt-2">
            {sustainability.overall_score} <span className="text-lg font-normal text-[#A7F3D0]">/ 100</span>
          </div>
          <div className="text-[11px] text-[#D1FAE5] mt-2">Preliminary Concept Rating</div>
        </Card>

        <Card className="p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#1E40AF]">
            <span className="inline-flex items-center gap-1.5"><Droplets className="h-4 w-4" /> Water Balance</span>
            <span>{water.score}/100</span>
          </div>
          <div className="text-xs text-[#4B5563] space-y-1">
            <div>Daily Demand ({water.occupants_estimated} occ.): <strong>{water.daily_consumption_liters.toLocaleString("en-IN")} L</strong></div>
            <div>Rainwater Potential: <strong>{water.rainwater_harvesting_potential_liters.toLocaleString("en-IN")} L/yr</strong></div>
            <div>Recommended Sump: <strong>{water.recommended_storage_liters.toLocaleString("en-IN")} L</strong></div>
          </div>
        </Card>

        <Card className="p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#B45309]">
            <span className="inline-flex items-center gap-1.5"><Sun className="h-4 w-4" /> Energy &amp; Solar</span>
            <span>{energy.score}/100</span>
          </div>
          <div className="text-xs text-[#4B5563] space-y-1">
            <div>Est. Monthly Demand: <strong>{energy.estimated_monthly_kwh} kWh</strong></div>
            <div>Rooftop Solar Potential: <strong>{energy.rooftop_solar_capacity_kw} kW</strong></div>
            <div>Solar Offset: <strong>{energy.solar_offset_pct}%</strong> · Daylight: <strong>{energy.daylight_ventilation_score}/100</strong></div>
          </div>
        </Card>

        <Card className="p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#14532D]">
            <span className="inline-flex items-center gap-1.5"><Leaf className="h-4 w-4" /> Embodied Carbon</span>
            <span>{environment.score}/100</span>
          </div>
          <div className="text-xs text-[#4B5563] space-y-1">
            <div>Indicative Carbon: <strong>{environment.embodied_carbon_tons_co2e} tCO2e</strong></div>
            <div>Material Carbon Factor: <strong>{environment.material_carbon_factor}x</strong></div>
            <div className="text-[11px] text-[#5B6470]">Lower factor = greener finishes</div>
          </div>
        </Card>
      </div>

      {/* Accessibility & Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#111827] inline-flex items-center gap-2">
              <Accessibility className="h-4 w-4 text-[#3B6E8C]" /> Accessibility Checklist
            </h3>
            <span className="text-xs font-semibold text-[#3B6E8C]">{accessibility.score}%</span>
          </div>
          <div className="space-y-2">
            {accessibility.checks.map((c) => (
              <div key={c.item} className="flex items-center justify-between text-xs border-b border-[#F1F3F0] pb-2 last:border-0">
                <span className="text-[#374151]">{c.item}</span>
                {c.passed ? (
                  <span className="inline-flex items-center gap-1 text-[#14532D] font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Ready
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#92400E] font-medium">
                    <XCircle className="h-3.5 w-3.5" /> Review
                  </span>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#111827]">Actionable Recommendations</h3>
          <ul className="space-y-2 text-xs text-[#4B5563]">
            {recommendations.map((rec, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#1F7A52] shrink-0" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
