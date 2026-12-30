"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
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
  { id: "2d", num: "01", label: "2D Plan", icon: Ruler },
  { id: "3d", num: "02", label: "3D Studio", icon: Box },
  { id: "mep", num: "03", label: "MEP Services", icon: Zap },
  { id: "materials", num: "04", label: "Materials", icon: Palette },
  { id: "boq", num: "05", label: "BOQ & Cost", icon: Calculator },
  { id: "sustainability", num: "06", label: "Sustainability", icon: Leaf },
  { id: "requirements", num: "07", label: "Brief", icon: ClipboardList },
  { id: "report", num: "08", label: "PDF Dossier", icon: FileText },
] as const;

type TabId = (typeof STUDIO_TABS)[number]["id"];

function StudioSkeleton() {
  return (
    <div className="min-h-screen bg-[#EFECE6] pt-16">
      <div className="fixed top-0 left-0 right-0 z-50 h-16 border-b border-[#1C1B19]/12 bg-[#EFECE6]/92" />
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-8 space-y-6 animate-pulse">
        <div className="h-12 w-80 bg-[#1C1B19]/8 rounded-[2px]" />
        <div className="h-10 w-full bg-[#1C1B19]/6 rounded-[2px]" />
        <div className="h-[520px] w-full bg-[#1C1B19]/8 rounded-[2px]" />
      </div>
    </div>
  );
}

function ProjectStudioInner() {
  const { user, loading: authLoading } = useAuth();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialTab = (STUDIO_TABS.find((t) => t.id === searchParams.get("tab"))?.id || "2d") as TabId;
  const [activeTab, setActiveTabState] = useState<TabId>(initialTab);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  // URL-first state sync for active studio tab
  const setActiveTab = (tab: TabId) => {
    setActiveTabState(tab);
    const next = new URLSearchParams(searchParams.toString());
    next.set("tab", tab);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const loadProject = (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError(null);
    apiFetch<Project>(`/api/projects/${params.id}`, { signal })
      .then(setProject)
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setLoadError(err instanceof Error ? err.message : "Could not load project.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user && params.id) {
      const controller = new AbortController();
      loadProject(controller.signal);
      return () => controller.abort();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading, params.id, router]);

  if (authLoading || loading) {
    return <StudioSkeleton />;
  }

  if (loadError || !project) {
    return (
      <div className="min-h-screen bg-[#EFECE6] pt-16">
        <Navbar />
        <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9B2C2C]">
            Load Error
          </div>
          <h1 className="font-display text-xl uppercase text-[#1C1B19]">Project Unavailable</h1>
          <p className="text-sm text-[#605D57]">{loadError || "This project could not be found."}</p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => loadProject()}
              className="rounded-full bg-[#1B4332] text-[#F4F1EB] px-5 py-2 font-mono text-[10px] uppercase tracking-[0.12em] cursor-pointer"
            >
              Retry
            </button>
            <Link
              href="/dashboard"
              className="rounded-full border border-[#1C1B19]/25 px-5 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#1C1B19]"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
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
      showToast("2D floor plan validated, saved & synced with 3D & BOQ.");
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
    <div className="min-h-screen flex flex-col bg-[#EFECE6] pt-16">
      <Navbar />

      {/* Monograph Studio Header Bar */}
      <div className="border-b border-[#1C1B19]/14 bg-[#F7F5F0]">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <Link
              href="/dashboard"
              aria-label="Back to dashboard"
              className="mt-1 rounded-full p-1.5 text-[#605D57] hover:bg-[#1C1B19]/8 hover:text-[#1C1B19] transition-colors shrink-0"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-lg sm:text-xl font-bold uppercase tracking-[-0.02em] text-[#1C1B19] truncate">
                  {project.name}
                </h1>
                <Badge tone={project.validation_json?.overall_color || "yellow"}>
                  {project.validation_json?.status || project.status}
                </Badge>
              </div>
              <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#605D57] mt-1">
                {project.location} · {project.plot_area_input} {project.plot_unit} (
                {project.plot_area_sqft.toLocaleString("en-IN")} sq.ft) · {project.configuration} ·{" "}
                {project.floors} · {project.design_style}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 shrink-0 border-t lg:border-t-0 border-[#1C1B19]/10 pt-3 lg:pt-0">
            <div>
              <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#605D57]">
                Built-Up
              </div>
              <div className="font-mono text-sm font-semibold text-[#1C1B19] tabular-nums">
                {project.floor_plan_json.total_built_up_sqft} sq.ft
              </div>
            </div>
            <div>
              <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#605D57]">
                Indicative Cost
              </div>
              <div className="font-mono text-sm font-semibold text-[#1B4332] tabular-nums">
                {formatINR(project.estimated_cost_inr, true)}
              </div>
            </div>
            <div>
              <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#605D57]">
                Sustainability
              </div>
              <div className="font-mono text-sm font-semibold text-[#4F6F92] tabular-nums">
                {project.sustainability_score} / 100
              </div>
            </div>
          </div>
        </div>

        {/* Numbered Editorial Studio Tabs */}
        <div
          className="mx-auto max-w-[1440px] px-4 sm:px-8 flex overflow-x-auto border-t border-[#1C1B19]/12"
          role="tablist"
          aria-label="Studio modules"
        >
          {STUDIO_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-3.5 font-mono text-[10px] uppercase tracking-[0.12em] border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? "border-[#1B4332] text-[#1C1B19] bg-[#EFECE6]/60 font-medium"
                    : "border-transparent text-[#605D57] hover:text-[#1C1B19]"
                }`}
              >
                <span className={active ? "text-[#1B4332]" : "text-[#605D57]/60"}>{tab.num}</span>
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 border border-[#D9A86C]/45 bg-[#1B1E21] text-[#F4F1EB] px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.06em] shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* Active Studio Workspace */}
      <main className="mx-auto w-full max-w-[1440px] px-4 sm:px-8 py-6 flex-1">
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
            mep={project.mep_json}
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
          <Card className="p-6 sm:p-8 space-y-6">
            <div className="border-b border-[#1C1B19]/12 pb-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#1B4332]">
                07 / Saved Specification
              </div>
              <h2 className="font-display text-lg uppercase font-bold text-[#1C1B19] mt-1">
                Project Brief
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs">
              {[
                ["Building Type", req.building_type],
                ["Floors", req.floors],
                ["Plot Dimensions", `${req.plot_width_ft} × ${req.plot_depth_ft} ft`],
                ["Plot Shape", req.plot_shape],
                ["Road Facing", req.road_facing],
                ["Orientation", req.building_orientation],
                ["Bedrooms / Baths", `${req.bedrooms} / ${req.bathrooms}`],
                ["Parking / Balconies", `${req.parking} / ${req.balcony}`],
                [
                  "Setbacks (F/R/L/R)",
                  `${req.setbacks?.front_ft} / ${req.setbacks?.rear_ft} / ${req.setbacks?.left_ft} / ${req.setbacks?.right_ft} ft`,
                ],
                ["Regional Tier", req.regional_tier],
              ].map(([k, v]) => (
                <div key={String(k)} className="border-b border-[#1C1B19]/10 pb-2">
                  <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#605D57]">
                    {k}
                  </div>
                  <div className="font-mono text-xs text-[#1C1B19] mt-1">{v}</div>
                </div>
              ))}
            </div>
            {req.additional_notes && (
              <div className="text-xs text-[#605D57] pt-2 leading-relaxed">
                <strong className="text-[#1C1B19]">Notes:</strong> {req.additional_notes}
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
    <Suspense fallback={<StudioSkeleton />}>
      <ProjectStudioInner />
    </Suspense>
  );
}
