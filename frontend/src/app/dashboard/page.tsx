"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  Copy,
  FileCheck2,
  FolderOpen,
  IndianRupee,
  Layers,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { formatDate, formatINR } from "@/lib/format";
import type { DashboardSummary, Project } from "@/lib/types";
import { Navbar } from "@/components/layout/Navbar";
import { Badge, Button, Card } from "@/components/ui/Primitives";

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [seeding, setSeeding] = useState(false);

  const loadDashboard = async () => {
    try {
      const data = await apiFetch<DashboardSummary>("/api/projects/dashboard");
      setSummary(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user) {
      apiFetch<DashboardSummary>("/api/projects/dashboard")
        .then(setSummary)
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [user, authLoading, router]);

  const handleSeedSample = async () => {
    setSeeding(true);
    try {
      const proj = await apiFetch<Project>("/api/projects/seed-sample", { method: "POST" });
      router.push(`/projects/${proj.id}`);
    } finally {
      setSeeding(false);
    }
  };

  const handleDuplicate = async (id: number) => {
    setBusyId(id);
    try {
      await apiFetch(`/api/projects/${id}/duplicate`, { method: "POST" });
      await loadDashboard();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number) => {
    setBusyId(id);
    try {
      await apiFetch(`/api/projects/${id}`, { method: "DELETE" });
      await loadDashboard();
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-[#EFECE6] pt-16">
        <Navbar />
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-10 space-y-4 animate-pulse">
          <div className="h-8 w-64 bg-[#1C1B19]/10" />
          <div className="h-40 w-full bg-[#1C1B19]/6" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#EFECE6] pt-16">
      <Navbar />
      <main className="mx-auto w-full max-w-[1440px] px-4 sm:px-8 py-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1C1B19]/14 pb-6">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1B4332] mb-1">
              Studio Workspace · {user.preferred_region}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-[-0.02em] text-[#1C1B19]">
              Welcome back, {user.full_name}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="outline" size="md" onClick={handleSeedSample} disabled={seeding}>
              <Sparkles className="h-4 w-4 text-[#1F7A52]" />
              {seeding ? "Generating Sample..." : "Load Sample: 5 Guntha Pune Villa"}
            </Button>
            <Link href="/projects/new">
              <Button variant="primary" size="md">
                <Plus className="h-4 w-4" />
                Create New Project
              </Button>
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-[#5B6470]">Total Projects</div>
              <div className="text-2xl font-semibold text-[#111827] mt-1">
                {summary?.total_projects ?? 0}
              </div>
            </div>
            <div className="h-10 w-10 rounded-md bg-[#EEF3EF] text-[#143D2B] flex items-center justify-center">
              <Layers className="h-5 w-5" />
            </div>
          </Card>
          <Card className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-[#5B6470]">Draft / In Progress</div>
              <div className="text-2xl font-semibold text-[#111827] mt-1">
                {summary?.draft_projects ?? 0}
              </div>
            </div>
            <div className="h-10 w-10 rounded-md bg-[#FFFBEB] text-[#92400E] flex items-center justify-center">
              <FolderOpen className="h-5 w-5" />
            </div>
          </Card>
          <Card className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-[#5B6470]">Validated / Completed</div>
              <div className="text-2xl font-semibold text-[#111827] mt-1">
                {summary?.completed_assessments ?? 0}
              </div>
            </div>
            <div className="h-10 w-10 rounded-md bg-[#ECFDF5] text-[#14532D] flex items-center justify-center">
              <FileCheck2 className="h-5 w-5" />
            </div>
          </Card>
          <Card className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-[#5B6470]">Estimated Portfolio Cost</div>
              <div className="text-2xl font-semibold text-[#143D2B] mt-1">
                {formatINR(summary?.estimated_total_cost_inr ?? 0, true)}
              </div>
            </div>
            <div className="h-10 w-10 rounded-md bg-[#EFF6FF] text-[#3B6E8C] flex items-center justify-center">
              <IndianRupee className="h-5 w-5" />
            </div>
          </Card>
        </div>

        {/* Projects & Activity Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#111827]">Recent Projects</h2>
              <Link href="/projects" className="text-xs font-medium text-[#143D2B] hover:underline">
                View all projects
              </Link>
            </div>

            {loading ? (
              <Card className="p-6 text-sm text-[#5B6470]">Loading projects...</Card>
            ) : !summary || summary.recent_projects.length === 0 ? (
              <Card className="p-8 text-center space-y-3">
                <div className="text-sm font-medium text-[#111827]">No residential projects yet</div>
                <p className="text-xs text-[#5B6470] max-w-md mx-auto">
                  Start a new project from your plot requirements or load the sample 5 Guntha Pune G+1 3BHK Contemporary Villa to explore all modules.
                </p>
                <div className="flex justify-center gap-2 pt-2">
                  <Button variant="outline" size="sm" onClick={handleSeedSample} disabled={seeding}>
                    Load Sample Villa
                  </Button>
                  <Link href="/projects/new">
                    <Button variant="primary" size="sm">Create New Project</Button>
                  </Link>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {summary.recent_projects.map((p) => (
                  <Card key={p.id} className="p-4 flex flex-col justify-between gap-4 hover:border-[#143D2B]/40 transition-colors">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-[#111827]">{p.name}</h3>
                          <p className="text-xs text-[#5B6470]">{p.location}</p>
                        </div>
                        <Badge
                          tone={
                            p.status === "Validated" || p.status === "Completed"
                              ? "green"
                              : "yellow"
                          }
                        >
                          {p.status}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-[#4B5563]">
                        <div>Plot: <span className="font-medium text-[#111827]">{p.plot_area_input} {p.plot_unit}</span></div>
                        <div>Floors: <span className="font-medium text-[#111827]">{p.floors}</span></div>
                        <div>Config: <span className="font-medium text-[#111827]">{p.configuration} · {p.design_style}</span></div>
                        <div>Est. Cost: <span className="font-medium text-[#143D2B]">{formatINR(p.estimated_cost_inr, true)}</span></div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#F1F3F0] pt-3">
                      <span className="text-[11px] text-[#5B6470]">Updated {formatDate(p.updated_at)}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleDuplicate(p.id)}
                          disabled={busyId === p.id}
                          title="Duplicate"
                          className="p-1.5 rounded text-[#5B6470] hover:bg-[#F3F4F6] cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(p.id)}
                          disabled={busyId === p.id}
                          title="Delete"
                          className="p-1.5 rounded text-[#5B6470] hover:bg-[#FEF2F2] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        <Link href={`/projects/${p.id}`}>
                          <Button size="sm" variant="primary">
                            Continue <ArrowUpRight className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="lg:col-span-4 space-y-4">
            <h2 className="text-base font-semibold text-[#111827]">Recent Activity</h2>
            <Card className="p-4 divide-y divide-[#F1F3F0]">
              {!summary || summary.recent_activity.length === 0 ? (
                <div className="text-xs text-[#5B6470] py-4 text-center">No recent activity recorded.</div>
              ) : (
                summary.recent_activity.map((act) => (
                  <div key={act.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-2.5">
                    <Activity className="h-3.5 w-3.5 text-[#1F7A52] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#111827]">{act.action}</div>
                      <div className="text-[11px] text-[#5B6470] truncate">{act.detail}</div>
                    </div>
                  </div>
                ))
              )}
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
