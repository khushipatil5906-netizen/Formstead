"use client";

import React, { useState } from "react";
import { Download, FileText } from "lucide-react";
import { downloadFileWithAuth } from "@/lib/api";
import { formatINR } from "@/lib/format";
import type { Project } from "@/lib/types";
import { Button, Card } from "@/components/ui/Primitives";

export function ReportPanel({ project }: { project: Project }) {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      await downloadFileWithAuth(
        `/api/planning/${project.id}/report/pdf`,
        `FORMSTEAD_${project.name.replace(/\s+/g, "_")}_Report.pdf`
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-[#111827] inline-flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#143D2B]" /> Comprehensive Project Feasibility Report (PDF)
          </h3>
          <p className="text-xs text-[#5B6470]">
            Includes cover page, table of contents, plot requirements, 2D floor plan drawings, room-wise area statement, geometry validation, MEP summary, material selections, 13-category BOQ, sustainability assessment, and assumptions.
          </p>
        </div>
        <Button variant="primary" size="lg" onClick={handleDownloadPDF} disabled={downloading}>
          <Download className="h-4 w-4" />
          {downloading ? "Generating PDF..." : "Download PDF Report"}
        </Button>
      </Card>

      {/* Live Report Preview Summary */}
      <Card className="p-6 space-y-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#1F7A52]">Report Data Snapshot</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="text-[#5B6470]">Project</div>
            <div className="font-semibold text-[#111827]">{project.name}</div>
          </div>
          <div>
            <div className="text-[#5B6470]">Built-Up Area</div>
            <div className="font-semibold text-[#111827]">{project.floor_plan_json.total_built_up_sqft} sq.ft</div>
          </div>
          <div>
            <div className="text-[#5B6470]">Indicative Cost</div>
            <div className="font-semibold text-[#143D2B]">{formatINR(project.estimated_cost_inr)}</div>
          </div>
          <div>
            <div className="text-[#5B6470]">Sustainability Score</div>
            <div className="font-semibold text-[#3B6E8C]">{project.sustainability_score} / 100</div>
          </div>
        </div>
      </Card>
    </div>
  );
}
