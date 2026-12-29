"use client";

import React, { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { MaterialItem } from "@/lib/types";
import { Button, Card } from "@/components/ui/Primitives";

interface Props {
  selectedMaterials: Record<string, MaterialItem>;
  onSelectMaterial: (updated: Record<string, MaterialItem>) => Promise<void>;
  busy?: boolean;
}

const CATEGORY_LABELS: Record<string, string> = {
  flooring: "Flooring",
  wall_finishes: "Wall Finishes",
  kitchen: "Kitchen",
  bathroom: "Bathroom",
  exterior: "Exterior Facade",
  doors_windows: "Doors & Windows",
};

export function MaterialStudio({ selectedMaterials, onSelectMaterial, busy = false }: Props) {
  const [catalog, setCatalog] = useState<Record<string, MaterialItem[]>>({});
  const [activeCategory, setActiveCategory] = useState<string>("flooring");

  useEffect(() => {
    apiFetch<{ catalog: Record<string, MaterialItem[]> }>("/api/planning/materials-catalog").then((res) => {
      setCatalog(res.catalog);
    });
  }, []);

  const items = catalog[activeCategory] || [];
  const current = selectedMaterials[activeCategory];

  const handleChoose = async (item: MaterialItem) => {
    const next = { ...selectedMaterials, [activeCategory]: item };
    await onSelectMaterial(next);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-[#D4DCD5] bg-[#EEF3EF] px-4 py-2.5 text-xs text-[#143D2B]">
        <strong>Indicative Material Rates:</strong> Selecting a finish updates both your 3D visualization and 13-category BOQ estimate. Rates shown are sample Indian market estimates, not live supplier quotes.
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setActiveCategory(key)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
              activeCategory === key
                ? "bg-[#143D2B] text-white"
                : "bg-white border border-[#D4D9D3] text-[#374151] hover:bg-[#F3F5F2]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Material Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => {
          const isSelected = current?.id === item.id;
          return (
            <Card
              key={item.id}
              className={`p-4 flex flex-col justify-between gap-4 ${
                isSelected ? "border-[#143D2B] ring-1 ring-[#143D2B]" : ""
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="h-12 w-12 rounded-md border border-[#D4D9D3] shrink-0 shadow-inner"
                    style={{ backgroundColor: item.color_hex }}
                  />
                  <div className="flex-1">
                    <h4 className="text-sm font-semibold text-[#111827]">{item.name}</h4>
                    <div className="text-xs font-mono text-[#1F7A52] mt-0.5">
                      ₹{item.price_per_unit} / {item.unit}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#4B5563] leading-relaxed">{item.description}</p>
              </div>

              <div className="flex items-center justify-between border-t border-[#F1F3F0] pt-3">
                <span className="text-[11px] text-[#5B6470]">
                  Carbon Factor: {item.embodied_carbon_factor}x
                </span>
                <Button
                  size="sm"
                  variant={isSelected ? "secondary" : "outline"}
                  onClick={() => handleChoose(item)}
                  disabled={busy || isSelected}
                >
                  {isSelected ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Selected
                    </>
                  ) : (
                    "Select Finish"
                  )}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
