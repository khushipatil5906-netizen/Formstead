"use client";

import React, { useState } from "react";

const UNITS = [
  { id: "guntha", label: "Guntha", factor: 1089 },
  { id: "sqft", label: "Sq.ft", factor: 1 },
  { id: "sqm", label: "Sq.m", factor: 10.7639104 },
  { id: "acres", label: "Acres", factor: 43560 },
] as const;

export function PlotUnitBar() {
  const [val, setVal] = useState("5");
  const [unit, setUnit] = useState<(typeof UNITS)[number]["id"]>("guntha");

  const num = Math.max(0, parseFloat(val) || 0);
  const current = UNITS.find((u) => u.id === unit) || UNITS[0];
  const sqft = num * current.factor;

  const fmt = (n: number, d = 0) =>
    n.toLocaleString("en-IN", { maximumFractionDigits: d });

  return (
    <div className="border-t border-b border-[#F4F1EB]/14 bg-[#24282C]/65 p-5 sm:p-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#D9A86C] shrink-0">
            Live Plot Converter
          </span>
          <input
            type="number"
            min="0"
            step="any"
            value={val}
            onChange={(e) => setVal(e.target.value)}
            aria-label="Plot area value"
            className="w-24 border-b border-[#F4F1EB]/40 bg-transparent px-1 py-1 font-mono text-lg text-[#F4F1EB] tabular-nums focus:border-[#D9A86C] focus-visible:outline-1 focus-visible:outline-[#D9A86C]"
          />
          <div className="flex flex-wrap gap-1" role="group" aria-label="Land measurement unit">
            {UNITS.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setUnit(u.id)}
                className={`px-3 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.1em] border transition-colors cursor-pointer ${
                  unit === u.id
                    ? "bg-[#D9A86C] text-[#1B1E21] border-[#D9A86C]"
                    : "border-[#F4F1EB]/18 text-[#9BA0A6] hover:text-[#F4F1EB] hover:border-[#F4F1EB]/45"
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 lg:gap-8 text-left lg:text-right">
          <div>
            <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#9BA0A6]">Sq.ft</div>
            <div className="font-mono text-sm text-[#F4F1EB] tabular-nums">{fmt(sqft, 0)}</div>
          </div>
          <div>
            <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#9BA0A6]">Sq.m</div>
            <div className="font-mono text-sm text-[#F4F1EB] tabular-nums">{fmt(sqft / 10.7639104, 1)}</div>
          </div>
          <div>
            <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#9BA0A6]">Guntha</div>
            <div className="font-mono text-sm text-[#F4F1EB] tabular-nums">{fmt(sqft / 1089, 2)}</div>
          </div>
          <div>
            <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#9BA0A6]">Indicative G+1 Footprint</div>
            <div className="font-mono text-sm text-[#D9A86C] tabular-nums">{fmt(sqft * 0.55, 0)} sq.ft</div>
          </div>
        </div>
      </div>
    </div>
  );
}
