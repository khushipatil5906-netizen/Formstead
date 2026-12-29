"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Box,
  Calculator,
  ClipboardList,
  FileText,
  Leaf,
  Palette,
  Ruler,
  Zap,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { formatINR } from "@/lib/format";
import type { BOQItem, FloorPlanData, MaterialItem, Project } from "@/lib/types";
import { Navbar } from "@/components/layout/Navbar";
import { Badge, Card } from "@/components/ui/Primitives";
import { FloorPlan2DEditor } from "@/components/studio/FloorPlan2DEditor";
import { Model3DViewer } from "@/components/studio/Model3DViewer";
import { MaterialStudio } from "@/components/studio/MaterialStudio";
import { MEPPlanner } from "@/components/studio/MEPPlanner";
import { BOQEstimator } from "@/components/studio/BOQEstimator";
import { SustainabilityPanel } from "@/components/studio/SustainabilityPanel";
import { ReportPanel } from "@/components/studio/ReportPanel";

const STUDIO_TABS = [
  { id: "2d", label: "2D Floor Plan", icon: Ruler },
  { id: "3d", label: "3D Studio", icon: Box },
  { id: "mep", label: "MEP Services", icon: Zap },
  { id: "materials", label: "Materials", icon: Palette },
  { id: "boq", label: "BOQ & Cost", icon: Calculator },
  { id: "sustainability", label: "Sustainability", icon: Leaf },
  { id: "requirements", label: "Requirements", icon: ClipboardList },
  { id: "report", label: "PDF Report", icon: FileText },
] as const;

function ProjectStudioInner() {
  const { user, loading: authLoading } = useAuth();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<(typeof STUDIO_TABS)[number]["id"]>("2d");
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user && params.id) {
      apiFetch<Project>(`/api/projects/${params.id}`)
        .then(setProject)
        .catch(() => router.push("/dashboard"))
        .finally(() => setLoading(false));
    }
  }, [user, authLoading, params.id, router]);

  if (authLoading || loading || !project) {
    return (
      <div className="min-h-screen bg-[#F8F9F7]">
        <Navbar />
        <div className="mx-auto max-w-[1440px] p-8 text-sm text-[#5B6470]">Loading architectural studio...</div>
      </div>
    );
  }

  const handleSaveAndValidatePlan = async (updatedPlan: FloorPlanData) => {
    setBusy(true);
    try {
      const updated = await apiFetch<Project>(`/api/planning/${project.id}/validate-plan`, {
        method: "POST",
        body: JSON.stringify({ floor_plan: updatedPlan }),
      });
      setProject(updated);
      showToast("2D floor plan validated, saved, and synced with 3D & BOQ.");
    } finally {
      setBusy(false);
    }
  };

  const handleRegeneratePlan = async () => {
    setBusy(true);
    try {
      const updated = await apiFetch<Project>(`/api/planning/${project.id}/generate-plan`, {
        method: "POST",
      });
      setProject(updated);
      showToast("Regenerated preliminary 2D floor plan.");
    } finally {
      setBusy(false);
    }
  };

  const handleRegenerateMEP = async () => {
    setBusy(true);
    try {
      const updated = await apiFetch<Project>(`/api/planning/${project.id}/generate-mep`, {
        method: "POST",
      });
      setProject(updated);
      showToast("MEP routes recomputed.");
    } finally {
      setBusy(false);
    }
  };

  const handleSelectMaterial = async (materials: Record<string, MaterialItem>) => {
    setBusy(true);
    try {
      const updated = await apiFetch<Project>(`/api/planning/${project.id}/update-materials`, {
        method: "POST",
        body: JSON.stringify({ materials }),
      });
      setProject(updated);
      showToast("Material updated — 3D Studio, BOQ & Sustainability refreshed.");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBOQ = async (items: BOQItem[], regionalTier: string) => {
    setBusy(true);
    try {
      const updated = await apiFetch<Project>(`/api/planning/${project.id}/recalculate-boq`, {
        method: "POST",
        body: JSON.stringify({ items, regional_tier: regionalTier }),
      });
      setProject(updated);
      showToast("BOQ recalculated and saved.");
    } finally {
      setBusy(false);
    }
  };

  const handleRecalcSustainability = async () => {
    setBusy(true);
    try {
      const updated = await apiFetch<Project>(`/api/planning/${project.id}/calculate-sustainability`, {
        method: "POST",
      });
      setProject(updated);
      showToast("Sustainability assessment updated.");
    } finally {
      setBusy(false);
    }
  };

  const req = project.requirements_json;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9F7]">
      <Navbar />

      {/* Studio Header Bar */}
      <div className="border-b border-[#E2E6E1] bg-white">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Link href="/dashboard" className="mt-1 rounded p-1.5 text-[#5B6470] hover:bg-[#F3F4F6]">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-lg sm:text-xl font-semibold text-[#111827]">{project.name}</h1>
                <Badge tone={project.validation_json?.overall_color || "yellow"}>
                  {project.validation_json?.status || project.status}
                </Badge>
              </div>
              <div className="text-xs text-[#5B6470] mt-0.5">
                {project.location} · {project.plot_area_input} {project.plot_unit} ({project.plot_area_sqft.toLocaleString("en-IN")} sq.ft) · {project.configuration} · {project.floors} · {project.design_style}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs">
            <div>
              <div className="text-[#5B6470]">Built-Up Area</div>
              <div className="font-semibold text-[#111827]">{project.floor_plan_json.total_built_up_sqft} sq.ft</div>
            </div>
            <div>
              <div className="text-[#5B6470]">Indicative Cost</div>
              <div className="font-semibold text-[#143D2B]">{formatINR(project.estimated_cost_inr, true)}</div>
            </div>
            <div>
              <div className="text-[#5B6470]">Sustainability</div>
              <div className="font-semibold text-[#3B6E8C]">{project.sustainability_score} / 100</div>
            </div>
          </div>
        </div>

        {/* Studio Navigation Tabs */}
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 flex overflow-x-auto gap-1 border-t border-[#F1F3F0]">
          {STUDIO_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? "border-[#143D2B] text-[#143D2B] bg-[#FAFBF9]"
                    : "border-transparent text-[#5B6470] hover:text-[#111827]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-md bg-[#143D2B] text-white px-4 py-2.5 text-xs shadow-lg">
          {toast}
        </div>
      )}

      {/* Active Studio Workspace */}
      <main className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 py-6 flex-1">
        {activeTab === "2d" && (
          <FloorPlan2DEditor
            key={`fp-${project.updated_at}`}
            floorPlan={project.floor_plan_json}
            validation={project.validation_json}
            onSaveAndValidate={handleSaveAndValidatePlan}
            onRegenerate={handleRegeneratePlan}
            busy={busy}
          />
        )}

        {activeTab === "3d" && (
          <Model3DViewer
            floorPlan={project.floor_plan_json}
            materials={project.materials_json}
            onSwitchTo2D={() => setActiveTab("2d")}
          />
        )}

        {activeTab === "mep" && (
          <MEPPlanner
            floorPlan={project.floor_plan_json}
            mep={project.mep_json}
            onRegenerateMEP={handleRegenerateMEP}
            busy={busy}
          />
        )}

        {activeTab === "materials" && (
          <MaterialStudio
            selectedMaterials={project.materials_json}
            onSelectMaterial={handleSelectMaterial}
            busy={busy}
          />
        )}

        {activeTab === "boq" && (
          <BOQEstimator
            key={`boq-${project.updated_at}`}
            projectId={project.id}
            boq={project.boq_json}
            onSaveBOQ={handleSaveBOQ}
            busy={busy}
          />
        )}

        {activeTab === "sustainability" && (
          <SustainabilityPanel
            sustainability={project.sustainability_json}
            onRecalculate={handleRecalcSustainability}
            busy={busy}
          />
        )}

        {activeTab === "requirements" && (
          <Card className="p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111827]">Saved Project Requirements</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div><span className="text-[#5B6470]">Building Type:</span> <strong>{req.building_type}</strong></div>
              <div><span className="text-[#5B6470]">Floors:</span> <strong>{req.floors}</strong></div>
              <div><span className="text-[#5B6470]">Plot Dimensions:</span> <strong>{req.plot_width_ft} × {req.plot_depth_ft} ft</strong></div>
              <div><span className="text-[#5B6470]">Plot Shape:</span> <strong>{req.plot_shape}</strong></div>
              <div><span className="text-[#5B6470]">Road Facing:</span> <strong>{req.road_facing}</strong></div>
              <div><span className="text-[#5B6470]">Orientation:</span> <strong>{req.building_orientation}</strong></div>
              <div><span className="text-[#5B6470]">Bedrooms / Baths:</span> <strong>{req.bedrooms} / {req.bathrooms}</strong></div>
              <div><span className="text-[#5B6470]">Parking / Balconies:</span> <strong>{req.parking} / {req.balcony}</strong></div>
              <div><span className="text-[#5B6470]">Setbacks (F/R/L/R):</span> <strong>{req.setbacks?.front_ft} / {req.setbacks?.rear_ft} / {req.setbacks?.left_ft} / {req.setbacks?.right_ft} ft</strong></div>
              <div><span className="text-[#5B6470]">Regional Tier:</span> <strong>{req.regional_tier}</strong></div>
            </div>
            {req.additional_notes && (
              <div className="text-xs text-[#4B5563] border-t border-[#E2E6E1] pt-3">
                <strong>Notes:</strong> {req.additional_notes}
              </div>
            )}
          </Card>
        )}

        {activeTab === "report" && <ReportPanel project={project} />}
      </main>
    </div>
  );
}

export default function ProjectStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8F9F7]">
          <div className="h-14 border-b border-[#E2E6E1] bg-white" />
          <div className="mx-auto max-w-[1440px] p-8 text-sm text-[#5B6470]">
            Loading architectural studio...
          </div>
        </div>
      }
    >
      <ProjectStudioInner />
    </Suspense>
  );
}
