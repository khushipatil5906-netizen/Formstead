"use client";

import React, { useState } from "react";
import { Download, FileText } from "lucide-react";
import { downloadFileWithAuth } from "@/lib/api";
import { formatINR } from "@/lib/format";
import type { Project } from "@/lib/types";
import { Button, Card } from "@/components/ui/Primitives";

export function ReportPanel({ project }: { project: Project }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownloadPDF = async () => {
    setDownloading(true);
    setError(null);
    try {
      await downloadFileWithAuth(
        `/api/planning/${project.id}/report/pdf`,
        `FORMSTEAD_${project.name.replace(/\s+/g, "_")}_Report.pdf`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF generation failed.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#4F6F92] text-[#F6F4EF] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#F0DEC4] inline-flex items-center gap-2">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" /> 08 / Client Deliverable
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-[-0.02em]">
            Feasibility Dossier{" "}
            <span className="font-serif italic font-normal lowercase text-[#F0DEC4]">
              (PDF export).
            </span>
          </h3>
          <p className="text-xs sm:text-sm text-[#D7E2EE] leading-relaxed">
            Cover page, plot requirements, 2D floor plan drawings, room area statement, geometry
            validation, MEP summary, material finishes, 13-category ₹ BOQ, sustainability score, and
            engineering assumptions.
          </p>
        </div>
        <Button variant="cream" size="lg" onClick={handleDownloadPDF} disabled={downloading}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          {downloading ? "Generating PDF..." : "Download PDF Dossier"}
        </Button>
      </div>

      {error && (
        <div role="alert" className="border border-[#9B2C2C]/35 bg-[#9B2C2C]/8 px-4 py-3 font-mono text-xs text-[#9B2C2C]">
          {error}
        </div>
      )}

      <Card className="p-6 sm:p-8 space-y-5">
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#1B4332] border-b border-[#1C1B19]/12 pb-3">
          Dossier Snapshot
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          {[
            ["Project", project.name],
            ["Built-Up Area", `${project.floor_plan_json.total_built_up_sqft} sq.ft`],
            ["Indicative Cost", formatINR(project.estimated_cost_inr)],
            ["Sustainability", `${project.sustainability_score} / 100`],
          ].map(([k, v]) => (
            <div key={String(k)}>
              <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#605D57]">{k}</div>
              <div className="font-mono text-sm font-semibold text-[#1C1B19] mt-1 tabular-nums truncate">
                {v}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
