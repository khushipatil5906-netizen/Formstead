"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { convertUnitToSqft } from "@/lib/format";
import type { Project, ProjectRequirements } from "@/lib/types";
import { Navbar } from "@/components/layout/Navbar";
import { Button, Card, Input, Select } from "@/components/ui/Primitives";

const INITIAL_REQ: ProjectRequirements = {
  project_name: "",
  location: "Pune, Maharashtra",
  plot_area_value: 2400,
  plot_area_unit: "sqft",
  plot_width_ft: 40,
  plot_depth_ft: 60,
  plot_shape: "Rectangular",
  road_facing: "East",
  building_orientation: "East",
  setbacks: { front_ft: 10, rear_ft: 6, left_ft: 5, right_ft: 5 },
  building_type: "Villa",
  floors: "G+1",
  bedrooms: 3,
  bathrooms: 3,
  kitchen: 1,
  living_room: 1,
  dining_area: 1,
  balcony: 2,
  parking: 1,
  staircase: true,
  utility_area: true,
  design_style: "Contemporary",
  additional_notes: "",
  regional_tier: "Pune / Tier-1",
};

const TYPOLOGY_PRESETS: Record<string, Partial<ProjectRequirements>> = {
  bungalow: {
    project_name: "3BHK Bungalow Concept",
    plot_area_value: 3,
    plot_area_unit: "guntha",
    plot_width_ft: 54,
    plot_depth_ft: 60,
    building_type: "Bungalow",
    floors: "G",
    bedrooms: 3,
    bathrooms: 3,
    balcony: 1,
    design_style: "Minimalist",
  },
  "courtyard-villa": {
    project_name: "Courtyard Villa Study",
    plot_area_value: 5,
    plot_area_unit: "guntha",
    plot_width_ft: 60,
    plot_depth_ft: 90,
    building_type: "Villa",
    floors: "G+1",
    bedrooms: 4,
    bathrooms: 4,
    balcony: 2,
    design_style: "Contemporary",
  },
  "joint-family": {
    project_name: "G+2 Joint Family Residence",
    plot_area_value: 8,
    plot_area_unit: "guntha",
    plot_width_ft: 72,
    plot_depth_ft: 120,
    plot_shape: "Corner Plot",
    building_type: "Independent House",
    floors: "G+2",
    bedrooms: 6,
    bathrooms: 6,
    balcony: 4,
    parking: 2,
    design_style: "Modern",
  },
  farmhouse: {
    project_name: "Deccan Farmhouse Pavilion",
    plot_area_value: 0.5,
    plot_area_unit: "acres",
    plot_width_ft: 120,
    plot_depth_ft: 180,
    building_type: "Bungalow",
    floors: "G",
    bedrooms: 3,
    bathrooms: 3,
    balcony: 2,
    parking: 2,
    design_style: "Luxury",
  },
};

function NewProjectWizardInner() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const typology = searchParams.get("typology") || "";
  const [step, setStep] = useState(1);
  const [req, setReq] = useState<ProjectRequirements>(() => ({
    ...INITIAL_REQ,
    ...(typology && TYPOLOGY_PRESETS[typology] ? TYPOLOGY_PRESETS[typology] : {}),
  }));
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      const next = typology ? `/projects/new?typology=${encodeURIComponent(typology)}` : "/projects/new";
      router.push(`/login?next=${encodeURIComponent(next)}`);
    }
  }, [user, authLoading, router, typology]);

  const areaSqft = convertUnitToSqft(req.plot_area_value || 0, req.plot_area_unit);
  const areaSqm = (areaSqft / 10.7639104).toFixed(1);
  const areaGuntha = (areaSqft / 1089).toFixed(2);
  const areaAcres = (areaSqft / 43560).toFixed(4);

  const handleNext = () => {
    setError("");
    if (step === 1) {
      if (!req.project_name.trim()) {
        setError("Please enter a project name.");
        return;
      }
      if (req.plot_width_ft < 18 || req.plot_depth_ft < 20) {
        setError("Plot width must be >= 18 ft and depth >= 20 ft.");
        return;
      }
    }
    setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const proj = await apiFetch<Project>("/api/projects", {
        method: "POST",
        body: JSON.stringify({ requirements: req, generate_initial_plan: true }),
      });
      router.push(`/projects/${proj.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create project.");
      setSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen flex flex-col bg-[#EFECE6] pt-16">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl px-4 sm:px-8 py-10 space-y-8">
        <div className="border-b border-[#1C1B19]/14 pb-6">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1B4332] mb-1">
            New Feasibility Brief
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-[-0.02em] text-[#1C1B19]">
            Create Residential Project
          </h1>
          <p className="text-xs text-[#605D57] mt-1">
            Define plot geometry, setbacks, room program, and architectural style to generate your concept studio.
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { num: 1, title: "Plot & Site Details" },
            { num: 2, title: "Room Program" },
            { num: 3, title: "Style & Generate" },
          ].map((item) => {
            const active = step === item.num;
            const done = step > item.num;
            return (
              <div
                key={item.num}
                className={`flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-xs font-medium ${
                  active
                    ? "border-[#143D2B] bg-[#EEF3EF] text-[#143D2B]"
                    : done
                    ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#14532D]"
                    : "border-[#E2E6E1] bg-white text-[#5B6470]"
                }`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white border border-current text-[11px]">
                  {done ? <Check className="h-3 w-3" /> : item.num}
                </span>
                <span>{item.title}</span>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
            {error}
          </div>
        )}

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {step === 1 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Project Name *"
                    placeholder="e.g., Kothrud Courtyard Villa"
                    value={req.project_name}
                    onChange={(e) => setReq({ ...req, project_name: e.target.value })}
                    required
                  />
                  <Input
                    label="Project Location *"
                    placeholder="e.g., Pune, Maharashtra"
                    value={req.location}
                    onChange={(e) => setReq({ ...req, location: e.target.value })}
                    required
                  />
                </div>

                {/* Indian Land Measurement Converter */}
                <div className="rounded-md border border-[#E2E6E1] bg-[#FAFBF9] p-4 space-y-3">
                  <div className="text-xs font-semibold text-[#143D2B]">Indian Land Measurement &amp; Unit Conversion</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Plot Area Value"
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={req.plot_area_value}
                      onChange={(e) => setReq({ ...req, plot_area_value: parseFloat(e.target.value) || 0 })}
                    />
                    <Select
                      label="Unit"
                      value={req.plot_area_unit}
                      onChange={(e) =>
                        setReq({ ...req, plot_area_unit: e.target.value as ProjectRequirements["plot_area_unit"] })
                      }
                    >
                      <option value="sqft">Square Feet (sq.ft)</option>
                      <option value="sqm">Square Metres (sq.m)</option>
                      <option value="guntha">Guntha (1,089 sq.ft)</option>
                      <option value="acres">Acres (43,560 sq.ft)</option>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] font-mono text-[#4B5563]">
                    <div className="bg-white border border-[#E2E6E1] rounded px-2.5 py-1.5">{areaSqft.toLocaleString("en-IN")} sq.ft</div>
                    <div className="bg-white border border-[#E2E6E1] rounded px-2.5 py-1.5">{areaSqm} sq.m</div>
                    <div className="bg-white border border-[#E2E6E1] rounded px-2.5 py-1.5">{areaGuntha} Guntha</div>
                    <div className="bg-white border border-[#E2E6E1] rounded px-2.5 py-1.5">{areaAcres} Acres</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <Input
                    label="Plot Width (ft)"
                    type="number"
                    min="18"
                    value={req.plot_width_ft}
                    onChange={(e) => setReq({ ...req, plot_width_ft: parseFloat(e.target.value) || 30 })}
                  />
                  <Input
                    label="Plot Depth (ft)"
                    type="number"
                    min="20"
                    value={req.plot_depth_ft}
                    onChange={(e) => setReq({ ...req, plot_depth_ft: parseFloat(e.target.value) || 40 })}
                  />
                  <Select
                    label="Plot Shape"
                    value={req.plot_shape}
                    onChange={(e) => setReq({ ...req, plot_shape: e.target.value as ProjectRequirements["plot_shape"] })}
                  >
                    <option value="Rectangular">Rectangular</option>
                    <option value="Square">Square</option>
                    <option value="Corner Plot">Corner Plot</option>
                    <option value="Irregular">Irregular</option>
                  </Select>
                  <Select
                    label="Road Facing"
                    value={req.road_facing}
                    onChange={(e) => setReq({ ...req, road_facing: e.target.value as ProjectRequirements["road_facing"] })}
                  >
                    <option value="East">East</option>
                    <option value="North">North</option>
                    <option value="West">West</option>
                    <option value="South">South</option>
                    <option value="North-East">North-East</option>
                    <option value="North-West">North-West</option>
                  </Select>
                </div>

                <div>
                  <div className="text-xs font-medium text-[#374151] mb-2">Mandatory Setbacks (ft)</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <Input
                      label="Front Setback"
                      type="number"
                      min="0"
                      value={req.setbacks.front_ft}
                      onChange={(e) =>
                        setReq({ ...req, setbacks: { ...req.setbacks, front_ft: parseFloat(e.target.value) || 0 } })
                      }
                    />
                    <Input
                      label="Rear Setback"
                      type="number"
                      min="0"
                      value={req.setbacks.rear_ft}
                      onChange={(e) =>
                        setReq({ ...req, setbacks: { ...req.setbacks, rear_ft: parseFloat(e.target.value) || 0 } })
                      }
                    />
                    <Input
                      label="Left Setback"
                      type="number"
                      min="0"
                      value={req.setbacks.left_ft}
                      onChange={(e) =>
                        setReq({ ...req, setbacks: { ...req.setbacks, left_ft: parseFloat(e.target.value) || 0 } })
                      }
                    />
                    <Input
                      label="Right Setback"
                      type="number"
                      min="0"
                      value={req.setbacks.right_ft}
                      onChange={(e) =>
                        setReq({ ...req, setbacks: { ...req.setbacks, right_ft: parseFloat(e.target.value) || 0 } })
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Select
                    label="Building Type"
                    value={req.building_type}
                    onChange={(e) =>
                      setReq({ ...req, building_type: e.target.value as ProjectRequirements["building_type"] })
                    }
                  >
                    <option value="Villa">Villa</option>
                    <option value="Bungalow">Bungalow</option>
                    <option value="Independent House">Independent House</option>
                  </Select>
                  <Select
                    label="Number of Floors"
                    value={req.floors}
                    onChange={(e) => setReq({ ...req, floors: e.target.value as ProjectRequirements["floors"] })}
                  >
                    <option value="G">Ground Only (G)</option>
                    <option value="G+1">Ground + 1 (G+1)</option>
                    <option value="G+2">Ground + 2 (G+2)</option>
                  </Select>
                  <Select
                    label="Building Orientation"
                    value={req.building_orientation}
                    onChange={(e) =>
                      setReq({ ...req, building_orientation: e.target.value as ProjectRequirements["building_orientation"] })
                    }
                  >
                    <option value="East">East</option>
                    <option value="North">North</option>
                    <option value="West">West</option>
                    <option value="South">South</option>
                  </Select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <Input
                    label="Bedrooms"
                    type="number"
                    min="1"
                    max="8"
                    value={req.bedrooms}
                    onChange={(e) => setReq({ ...req, bedrooms: parseInt(e.target.value) || 1 })}
                  />
                  <Input
                    label="Bathrooms"
                    type="number"
                    min="1"
                    max="10"
                    value={req.bathrooms}
                    onChange={(e) => setReq({ ...req, bathrooms: parseInt(e.target.value) || 1 })}
                  />
                  <Input
                    label="Balconies"
                    type="number"
                    min="0"
                    max="6"
                    value={req.balcony}
                    onChange={(e) => setReq({ ...req, balcony: parseInt(e.target.value) || 0 })}
                  />
                  <Input
                    label="Car Parking Bays"
                    type="number"
                    min="0"
                    max="6"
                    value={req.parking}
                    onChange={(e) => setReq({ ...req, parking: parseInt(e.target.value) || 0 })}
                  />
                </div>

                <div className="flex flex-wrap gap-6 pt-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-[#374151] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={req.staircase}
                      onChange={(e) => setReq({ ...req, staircase: e.target.checked })}
                      className="rounded border-[#D4D9D3]"
                    />
                    Internal Staircase Lobby
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-[#374151] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={req.utility_area}
                      onChange={(e) => setReq({ ...req, utility_area: e.target.checked })}
                      className="rounded border-[#D4D9D3]"
                    />
                    Dedicated Utility / Wash Area
                  </label>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Select
                    label="Architectural Design Style"
                    value={req.design_style}
                    onChange={(e) =>
                      setReq({ ...req, design_style: e.target.value as ProjectRequirements["design_style"] })
                    }
                  >
                    <option value="Contemporary">Contemporary</option>
                    <option value="Modern">Modern</option>
                    <option value="Traditional Indian">Traditional Indian</option>
                    <option value="Minimalist">Minimalist</option>
                    <option value="Luxury">Luxury</option>
                  </Select>
                  <Select
                    label="Regional Construction Rate Tier"
                    value={req.regional_tier}
                    onChange={(e) =>
                      setReq({ ...req, regional_tier: e.target.value as ProjectRequirements["regional_tier"] })
                    }
                  >
                    <option value="Pune / Tier-1">Pune / Tier-1</option>
                    <option value="Metro Tier-1">Metro Tier-1 (Mumbai / Bengaluru / NCR)</option>
                    <option value="Tier-2 City">Tier-2 City</option>
                    <option value="Semi-Urban">Semi-Urban</option>
                  </Select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-[#374151]">Additional Requirements / Notes</label>
                  <textarea
                    rows={3}
                    value={req.additional_notes}
                    onChange={(e) => setReq({ ...req, additional_notes: e.target.value })}
                    placeholder="e.g., Vastu-aligned kitchen in SE, double-height living, home office..."
                    className="w-full rounded-md border border-[#D4D9D3] bg-white px-3 py-2 text-sm focus:border-[#143D2B] focus:outline-none"
                  />
                </div>

                <div className="rounded-md border border-[#E2E6E1] bg-[#FAFBF9] p-4 text-xs text-[#4B5563] space-y-1">
                  <div className="font-semibold text-[#111827]">Ready to Generate Preliminary Studio</div>
                  <div>
                    {req.project_name} · {req.location} · {req.plot_width_ft}×{req.plot_depth_ft} ft ({areaSqft.toLocaleString("en-IN")} sq.ft) · {req.bedrooms} BHK {req.floors} {req.design_style} {req.building_type}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-[#E2E6E1] pt-4">
              {step > 1 ? (
                <Button type="button" variant="outline" onClick={() => setStep((s) => s - 1)}>
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
              ) : (
                <div />
              )}

              {step < 3 ? (
                <Button type="button" variant="primary" onClick={handleNext}>
                  Next Step <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? "Generating Concept & BOQ..." : "Generate Project Studio"}
                </Button>
              )}
            </div>
          </form>
        </Card>
      </main>
    </div>
  );
}

export default function NewProjectWizardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#EFECE6] pt-16">
          <div className="fixed top-0 left-0 right-0 h-16 border-b border-[#1C1B19]/12 bg-[#EFECE6]/92" />
        </div>
      }
    >
      <NewProjectWizardInner />
    </Suspense>
  );
}
