"use client";

import React, { useState } from "react";
import { AlertTriangle, Droplets, RefreshCw, Waves, Zap } from "lucide-react";
import type { FloorPlanData, MEPData, MEPNode } from "@/lib/types";
import { Badge, Button, Card } from "@/components/ui/Primitives";

interface Props {
  floorPlan: FloorPlanData;
  mep: MEPData;
  onRegenerateMEP: () => Promise<void>;
  busy?: boolean;
}

export function MEPPlanner({ floorPlan, mep, onRegenerateMEP, busy = false }: Props) {
  const [selectedFloor, setSelectedFloor] = useState(0);
  const [showElectrical, setShowElectrical] = useState(true);
  const [showWater, setShowWater] = useState(true);
  const [showDrainage, setShowDrainage] = useState(true);
  const [selectedNode, setSelectedNode] = useState<MEPNode | null>(null);

  const PX = 9;
  const pad = 30;
  const svgW = floorPlan.plot_width_ft * PX + pad * 2;
  const svgH = floorPlan.plot_depth_ft * PX + pad * 2;

  const floorRooms = floorPlan.rooms.filter((r) => r.floor === selectedFloor);

  const renderRoutes = (routes: { id: string; floor: number; points: number[][] }[], color: string) =>
    routes
      .filter((rt) => rt.floor === selectedFloor)
      .map((rt) => (
        <polyline
          key={rt.id}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeDasharray={color === "#16A34A" ? "4 3" : undefined}
          opacity={0.85}
          points={rt.points.map(([x, y]) => `${pad + x * PX},${pad + y * PX}`).join(" ")}
        />
      ));

  const renderNodes = (nodes: MEPNode[], color: string) =>
    nodes
      .filter((n) => n.floor === selectedFloor)
      .map((n) => (
        <g
          key={n.id}
          className="cursor-pointer"
          onClick={() => setSelectedNode(n)}
        >
          <circle
            cx={pad + n.x * PX}
            cy={pad + n.y * PX}
            r={selectedNode?.id === n.id ? 6.5 : 4.5}
            fill={color}
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        </g>
      ));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-[#D9A86C] bg-[#1B1E21] text-[#F4F1EB] px-4 py-3 text-xs">
        <span>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#D9A86C] mr-2">
            Preliminary MEP
          </span>
          Conceptual electrical, water supply &amp; drainage routing. Must be certified by a licensed MEP engineer.
        </span>
        <Button size="sm" variant="cream" onClick={onRegenerateMEP} disabled={busy}>
          <RefreshCw className="h-3 w-3" aria-hidden="true" /> Recompute Routes
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-8 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E6E1] pb-3">
            <div className="flex items-center gap-1.5">
              {Array.from({ length: floorPlan.floors_count }).map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedFloor(idx)}
                  className={`px-3 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.1em] border cursor-pointer transition-colors ${
                    selectedFloor === idx
                      ? "bg-[#1B1E21] text-[#F4F1EB] border-[#1B1E21]"
                      : "border-[#1C1B19]/18 text-[#605D57] hover:border-[#1C1B19]"
                  }`}
                >
                  {idx === 0 ? "Ground Floor" : `Floor ${idx}`}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                onClick={() => setShowElectrical((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border cursor-pointer ${
                  showElectrical ? "bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]" : "bg-white border-[#E2E6E1] text-[#6B7280]"
                }`}
              >
                <Zap className="h-3.5 w-3.5" /> Electrical
              </button>
              <button
                onClick={() => setShowWater((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border cursor-pointer ${
                  showWater ? "bg-[#EFF6FF] border-[#BFDBFE] text-[#1E40AF]" : "bg-white border-[#E2E6E1] text-[#6B7280]"
                }`}
              >
                <Droplets className="h-3.5 w-3.5" /> Water Supply
              </button>
              <button
                onClick={() => setShowDrainage((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border cursor-pointer ${
                  showDrainage ? "bg-[#ECFDF5] border-[#A7F3D0] text-[#14532D]" : "bg-white border-[#E2E6E1] text-[#6B7280]"
                }`}
              >
                <Waves className="h-3.5 w-3.5" /> Drainage
              </button>
            </div>
          </div>

          <div className="overflow-auto border border-[#1C1B19]/14 bg-[#EFECE6]/55 h-[500px] flex items-center justify-center">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full">
              <rect
                x={pad}
                y={pad}
                width={floorPlan.plot_width_ft * PX}
                height={floorPlan.plot_depth_ft * PX}
                fill="#FFFFFF"
                stroke="#9CA3AF"
                strokeWidth="1.2"
              />
              {floorRooms.map((r) => (
                <g key={r.id}>
                  <rect
                    x={pad + r.x * PX}
                    y={pad + r.y * PX}
                    width={r.width * PX}
                    height={r.height * PX}
                    fill="#F9FAFB"
                    stroke="#CBD5E1"
                    strokeWidth="1.2"
                  />
                  <text
                    x={pad + (r.x + r.width / 2) * PX}
                    y={pad + (r.y + r.height / 2) * PX}
                    textAnchor="middle"
                    fontSize="8.5"
                    fill="#64748B"
                  >
                    {r.name}
                  </text>
                </g>
              ))}

              {showElectrical && renderRoutes(mep.electrical.routes, "#DC2626")}
              {showWater && renderRoutes(mep.water_supply.routes, "#2563EB")}
              {showDrainage && renderRoutes(mep.drainage.routes, "#16A34A")}

              {showElectrical && renderNodes(mep.electrical.nodes, "#DC2626")}
              {showWater && renderNodes(mep.water_supply.nodes, "#2563EB")}
              {showDrainage && renderNodes(mep.drainage.nodes, "#16A34A")}
            </svg>
          </div>
        </Card>

        <div className="lg:col-span-4 space-y-4">
          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#111827]">System Legend</h3>
            <div className="space-y-2 text-xs text-[#4B5563]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" /> Electrical (DB, Lights, Fans, Sockets)</span>
                <span className="font-mono">{mep.electrical.nodes.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" /> Water Supply (Inlet, UGT, OHT, Points)</span>
                <span className="font-mono">{mep.water_supply.nodes.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" /> Drainage (Traps, IC, Outlet)</span>
                <span className="font-mono">{mep.drainage.nodes.length}</span>
              </div>
            </div>
          </Card>

          <Card className="p-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#111827]">Selected Component</h3>
            {!selectedNode ? (
              <p className="text-xs text-[#5B6470]">Click any colored service node on the plan to inspect its details.</p>
            ) : (
              <div className="text-xs space-y-1 text-[#374151]">
                <div><strong>Label:</strong> {selectedNode.label}</div>
                <div><strong>Type:</strong> {selectedNode.type}</div>
                <div><strong>Floor:</strong> {selectedNode.floor === 0 ? "Ground" : `Floor ${selectedNode.floor}`}</div>
                <div><strong>Coordinates:</strong> ({selectedNode.x} ft, {selectedNode.y} ft)</div>
              </div>
            )}
          </Card>

          <Card className="p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#111827]">Clash &amp; Clearance Checks</h3>
              <Badge tone={mep.clashes.length > 0 ? "yellow" : "green"}>
                {mep.clashes.length} Alerts
              </Badge>
            </div>
            {mep.clashes.length === 0 ? (
              <p className="text-xs text-[#14532D]">No electrical-to-wet-zone proximity clashes detected.</p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {mep.clashes.map((c, idx) => (
                  <div key={idx} className="flex items-start gap-1.5 rounded border border-[#FDE68A] bg-[#FFFBEB] p-2 text-[11px] text-[#92400E]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{c.message}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
