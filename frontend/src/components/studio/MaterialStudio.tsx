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

const CATEGORY_TEXTURE_MAP: Record<string, string> = {
  flooring: "/assets/textures/travertine.webp",
  wall_finishes: "/assets/textures/lime_plaster.webp",
  kitchen: "/assets/textures/floor_tiles_02.webp",
  bathroom: "/assets/textures/grey_stone.webp",
  exterior: "/assets/textures/exposed_concrete.webp",
  doors_windows: "/assets/textures/teak_wood.webp",
};

export function MaterialStudio({ selectedMaterials, onSelectMaterial, busy = false }: Props) {
  const [catalog, setCatalog] = useState<Record<string, MaterialItem[]>>({});
  const [activeCategory, setActiveCategory] = useState<string>("flooring");
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<{ catalog: Record<string, MaterialItem[]> }>("/api/planning/materials-catalog", {
      signal: controller.signal,
    })
      .then((res) => setCatalog(res.catalog))
      .catch((err) => {
        if (err?.name !== "AbortError") {
          setLoadError(err instanceof Error ? err.message : "Could not load material catalog.");
        }
      });
    return () => controller.abort();
  }, []);

  const items = catalog[activeCategory] || [];
  const current = selectedMaterials[activeCategory];

  const handleChoose = async (item: MaterialItem) => {
    const next = { ...selectedMaterials, [activeCategory]: item };
    await onSelectMaterial(next);
  };

  return (
    <div className="space-y-5">
      <div className="border-l-2 border-[#D9A86C] bg-[#1B1E21] text-[#F4F1EB] px-4 py-3 text-xs leading-relaxed">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#D9A86C] mr-2">
          Indicative Rates
        </span>
        Selecting a finish live-updates your PBR 3D Studio, 13-category ₹ BOQ, and embodied carbon score.
      </div>

      {loadError && (
        <div role="alert" className="border border-[#9B2C2C]/35 bg-[#9B2C2C]/8 px-4 py-3 font-mono text-xs text-[#9B2C2C]">
          {loadError}
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveCategory(key)}
            className={`px-4 py-2 rounded-full font-mono text-[10px] uppercase tracking-[0.12em] border cursor-pointer transition-colors ${
              activeCategory === key
                ? "bg-[#1B1E21] text-[#F4F1EB] border-[#1B1E21]"
                : "bg-transparent border-[#1C1B19]/20 text-[#605D57] hover:border-[#1C1B19] hover:text-[#1C1B19]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Material Grid with real PBR Texture Preview Swatches */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((item) => {
          const isSelected = current?.id === item.id;
          const texSrc = CATEGORY_TEXTURE_MAP[activeCategory];
          return (
            <Card
              key={item.id}
              className={`overflow-hidden flex flex-col justify-between transition-colors ${
                isSelected ? "border-[#1B4332] ring-1 ring-[#1B4332]" : "hover:border-[#1C1B19]/35"
              }`}
            >
              <div>
                {/* Blended PBR Swatch Banner */}
                <div className="relative h-24 w-full overflow-hidden border-b border-[#1C1B19]/12">
                  <div
                    className="absolute inset-0"
                    style={{ backgroundColor: item.color_hex }}
                  />
                  {texSrc && (
                    <img
                      src={texSrc}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover mix-blend-multiply opacity-55"
                    />
                  )}
                  {isSelected && (
                    <div className="absolute top-2.5 right-2.5 bg-[#1B4332] text-[#F4F1EB] px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em]">
                      Active
                    </div>
                  )}
                </div>

                <div className="p-5 space-y-2">
                  <h4 className="font-display text-sm font-semibold uppercase tracking-[-0.01em] text-[#1C1B19]">
                    {item.name}
                  </h4>
                  <div className="font-mono text-xs text-[#1B4332] tabular-nums">
                    ₹{item.price_per_unit} / {item.unit}
                  </div>
                  <p className="text-xs text-[#605D57] leading-relaxed">{item.description}</p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#1C1B19]/10 px-5 py-3.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#605D57] tabular-nums">
                  Carbon {item.embodied_carbon_factor}x
                </span>
                <Button
                  size="sm"
                  variant={isSelected ? "primary" : "outline"}
                  onClick={() => handleChoose(item)}
                  disabled={busy || isSelected}
                >
                  {isSelected ? (
                    <>
                      <Check className="h-3 w-3" aria-hidden="true" /> Selected
                    </>
                  ) : (
                    "Apply Finish"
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
