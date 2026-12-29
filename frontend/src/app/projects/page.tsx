"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Copy, Plus, Search, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { formatDate, formatINR } from "@/lib/format";
import type { Project } from "@/lib/types";
import { Navbar } from "@/components/layout/Navbar";
import { Badge, Button, Card } from "@/components/ui/Primitives";

export default function SavedProjectsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await apiFetch<Project[]>("/api/projects");
      setProjects(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user) load();
  }, [user, authLoading, router]);

  const filtered = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.location.toLowerCase().includes(query.toLowerCase()) ||
      p.configuration.toLowerCase().includes(query.toLowerCase())
  );

  const handleDuplicate = async (id: number) => {
    await apiFetch(`/api/projects/${id}/duplicate`, { method: "POST" });
    await load();
  };

  const handleDelete = async (id: number) => {
    await apiFetch(`/api/projects/${id}`, { method: "DELETE" });
    await load();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9F7]">
      <Navbar />
      <main className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#111827]">Saved Projects</h1>
            <p className="text-xs text-[#5B6470]">Manage, duplicate, or open your residential feasibility studies.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[#5B6470] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects..."
                className="rounded-md border border-[#D4D9D3] bg-white pl-8 pr-3 py-1.5 text-xs focus:border-[#143D2B] focus:outline-none"
              />
            </div>
            <Link href="/projects/new">
              <Button size="sm" variant="primary">
                <Plus className="h-3.5 w-3.5" /> New Project
              </Button>
            </Link>
          </div>
        </div>

        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F3F5F2] border-b border-[#E2E6E1] text-xs uppercase text-[#4B5563]">
              <tr>
                <th className="px-4 py-3">Project Name</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Plot</th>
                <th className="px-4 py-3">Config &amp; Floors</th>
                <th className="px-4 py-3">Est. Cost</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Modified</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6E1]">
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-6 text-center text-[#5B6470]">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-[#5B6470]">No matching projects found.</td></tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAFBF9]">
                    <td className="px-4 py-3 font-medium text-[#111827]">{p.name}</td>
                    <td className="px-4 py-3 text-[#4B5563]">{p.location}</td>
                    <td className="px-4 py-3">{p.plot_area_input} {p.plot_unit}</td>
                    <td className="px-4 py-3">{p.configuration} · {p.floors}</td>
                    <td className="px-4 py-3 font-medium text-[#143D2B]">{formatINR(p.estimated_cost_inr, true)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={p.status === "Validated" || p.status === "Completed" ? "green" : "yellow"}>
                        {p.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-[#5B6470]">{formatDate(p.updated_at)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button onClick={() => handleDuplicate(p.id)} title="Duplicate" className="p-1.5 rounded hover:bg-[#F3F4F6] text-[#5B6470] cursor-pointer">
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => handleDelete(p.id)} title="Delete" className="p-1.5 rounded hover:bg-[#FEF2F2] text-[#B91C1C] cursor-pointer">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        <Link href={`/projects/${p.id}`}>
                          <Button size="sm" variant="primary">
                            Open <ArrowUpRight className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      </main>
    </div>
  );
}
