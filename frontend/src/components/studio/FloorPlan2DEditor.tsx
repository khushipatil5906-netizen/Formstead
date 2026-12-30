"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RefreshCw,
  RotateCcw,
  Save,
  XCircle,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { FloorPlanData, RoomNode, ValidationResult } from "@/lib/types";
import { Badge, Button, Card, Input } from "@/components/ui/Primitives";

const ROOM_COLORS: Record<string, string> = {
  living: "#E8F2EC",
  dining: "#EEF4F8",
  kitchen: "#FDF3E7",
  bedroom: "#F3F4F6",
  bathroom: "#E0F2FE",
  parking: "#E5E7EB",
  staircase: "#FEF3C7",
  balcony: "#DCFCE7",
  utility: "#F1F5F9",
};

interface Props {
  floorPlan: FloorPlanData;
  validation: ValidationResult;
  onSaveAndValidate: (updatedPlan: FloorPlanData) => Promise<void>;
  onRegenerate: () => Promise<void>;
  busy?: boolean;
}

export function FloorPlan2DEditor({
  floorPlan,
  validation,
  onSaveAndValidate,
  onRegenerate,
  busy = false,
}: Props) {
  const [draft, setDraft] = useState<FloorPlanData>(floorPlan);
  const [selectedFloor, setSelectedFloor] = useState(0);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [draggingRoom, setDraggingRoom] = useState<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const PX_PER_FT = 9;
  const pad = 36;
  const svgW = draft.plot_width_ft * PX_PER_FT + pad * 2;
  const svgH = draft.plot_depth_ft * PX_PER_FT + pad * 2;

  const floorRooms = draft.rooms.filter((r) => r.floor === selectedFloor);
  const selectedRoom = draft.rooms.find((r) => r.id === selectedRoomId) || null;

  const updateRoom = (id: string, patch: Partial<RoomNode>) => {
    setDraft((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch };
        next.area_sqft = Math.round(next.width * next.height * 10) / 10;
        return next;
      }),
    }));
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!draggingRoom) return;
    const dxFt = (e.clientX - draggingRoom.startClientX) / (PX_PER_FT * zoom);
    const dyFt = (e.clientY - draggingRoom.startClientY) / (PX_PER_FT * zoom);
    const snappedX = Math.round((draggingRoom.origX + dxFt) * 2) / 2;
    const snappedY = Math.round((draggingRoom.origY + dyFt) * 2) / 2;
    updateRoom(draggingRoom.id, { x: snappedX, y: snappedY });
  };

  const handleExportSVG = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgRef.current);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `FORMSTEAD_Floor_${selectedFloor}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sb = draft.setbacks;

  return (
    <div className="space-y-4">
      {/* Preliminary Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-[#D9A86C] bg-[#1B1E21] text-[#F4F1EB] px-4 py-3 text-xs">
        <span>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#D9A86C] mr-2">
            Concept Plan
          </span>
          Interactive rule-based layout for early feasibility. Drag rooms to reposition &amp; re-validate.
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="cream" onClick={onRegenerate} disabled={busy}>
            <RefreshCw className="h-3 w-3" aria-hidden="true" /> Regenerate
          </Button>
          <Button size="sm" variant="cream" onClick={() => setDraft(floorPlan)} disabled={busy}>
            <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset
          </Button>
          <Button size="sm" variant="cream" onClick={handleExportSVG}>
            <Download className="h-3 w-3" aria-hidden="true" /> Export SVG
          </Button>
          <Button size="sm" variant="secondary" onClick={() => onSaveAndValidate(draft)} disabled={busy}>
            <Save className="h-3 w-3" aria-hidden="true" /> {busy ? "Validating..." : "Validate & Save"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Main Interactive Canvas */}
        <Card className="lg:col-span-8 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E6E1] pb-3">
            <div className="flex items-center gap-1.5">
              {Array.from({ length: draft.floors_count }).map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setSelectedFloor(idx);
                    setSelectedRoomId(null);
                  }}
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

            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="outline" onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))}>
                <ZoomOut className="h-3.5 w-3.5" />
              </Button>
              <span className="text-xs font-mono w-12 text-center">{Math.round(zoom * 100)}%</span>
              <Button size="sm" variant="outline" onClick={() => setZoom((z) => Math.min(2.2, z + 0.15))}>
                <ZoomIn className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}>
                Fit
              </Button>
            </div>
          </div>

          <div className="overflow-auto border border-[#1C1B19]/14 bg-[#EFECE6]/55 h-[520px] flex items-center justify-center">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-full select-none"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: "center center",
              }}
              onMouseMove={handleMouseMove}
              onMouseUp={() => setDraggingRoom(null)}
              onMouseLeave={() => setDraggingRoom(null)}
            >
              {/* Plot Boundary */}
              <rect
                x={pad}
                y={pad}
                width={draft.plot_width_ft * PX_PER_FT}
                height={draft.plot_depth_ft * PX_PER_FT}
                fill="#FFFFFF"
                stroke="#111827"
                strokeWidth="2"
              />
              <text x={svgW / 2} y={pad - 12} textAnchor="middle" fontSize="10" fill="#4B5563">
                ROAD FACING: {draft.road_facing.toUpperCase()} ({draft.plot_width_ft} ft × {draft.plot_depth_ft} ft)
              </text>

              {/* Setback Dashed Envelope */}
              <rect
                x={pad + sb.left_ft * PX_PER_FT}
                y={pad + sb.front_ft * PX_PER_FT}
                width={(draft.plot_width_ft - sb.left_ft - sb.right_ft) * PX_PER_FT}
                height={(draft.plot_depth_ft - sb.front_ft - sb.rear_ft) * PX_PER_FT}
                fill="none"
                stroke="#1F7A52"
                strokeWidth="1.2"
                strokeDasharray="5 4"
              />

              {/* Rooms */}
              {floorRooms.map((r) => {
                const rx = pad + r.x * PX_PER_FT;
                const ry = pad + r.y * PX_PER_FT;
                const rw = r.width * PX_PER_FT;
                const rh = r.height * PX_PER_FT;
                const isSelected = r.id === selectedRoomId;
                return (
                  <g
                    key={r.id}
                    className="cursor-move"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      setSelectedRoomId(r.id);
                      setDraggingRoom({
                        id: r.id,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        origX: r.x,
                        origY: r.y,
                      });
                    }}
                  >
                    <rect
                      x={rx}
                      y={ry}
                      width={rw}
                      height={rh}
                      fill={ROOM_COLORS[r.room_type] || "#FFFFFF"}
                      stroke={isSelected ? "#3B6E8C" : "#143D2B"}
                      strokeWidth={isSelected ? 3 : 1.8}
                    />
                    {/* Staircase steps */}
                    {r.room_type === "staircase" &&
                      Array.from({ length: 7 }).map((_, si) => (
                        <line
                          key={si}
                          x1={rx + 4}
                          y1={ry + ((si + 1) * rh) / 8}
                          x2={rx + rw - 4}
                          y2={ry + ((si + 1) * rh) / 8}
                          stroke="#92400E"
                          strokeWidth="0.9"
                        />
                      ))}

                    {/* Openings (Doors & Windows) */}
                    {r.openings?.map((op) => {
                      const ow = op.width_ft * PX_PER_FT;
                      const off = op.offset_ft * PX_PER_FT;
                      const color = op.type === "door" ? "#B45309" : "#2563EB";
                      if (op.wall === "north") {
                        return <line key={op.id} x1={rx + off} y1={ry} x2={rx + Math.min(rw, off + ow)} y2={ry} stroke={color} strokeWidth="3.5" />;
                      }
                      if (op.wall === "south") {
                        return <line key={op.id} x1={rx + off} y1={ry + rh} x2={rx + Math.min(rw, off + ow)} y2={ry + rh} stroke={color} strokeWidth="3.5" />;
                      }
                      if (op.wall === "west") {
                        return <line key={op.id} x1={rx} y1={ry + off} x2={rx} y2={ry + Math.min(rh, off + ow)} stroke={color} strokeWidth="3.5" />;
                      }
                      return <line key={op.id} x1={rx + rw} y1={ry + off} x2={rx + rw} y2={ry + Math.min(rh, off + ow)} stroke={color} strokeWidth="3.5" />;
                    })}

                    <text x={rx + rw / 2} y={ry + rh / 2 - 4} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#111827">
                      {r.name}
                    </text>
                    <text x={rx + rw / 2} y={ry + rh / 2 + 8} textAnchor="middle" fontSize="8" fill="#4B5563">
                      {r.width}×{r.height} ft ({r.area_sqft} sq.ft)
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between text-[11px] text-[#5B6470]">
            <span>Drag any room to reposition (0.5 ft snap) · Click to edit dimensions</span>
            <span>
              Total Built-Up: <strong className="text-[#111827]">{draft.total_built_up_sqft} sq.ft</strong> · Ground Coverage: <strong className="text-[#111827]">{draft.ground_coverage_pct}%</strong>
            </span>
          </div>
        </Card>

        {/* Right Inspector & Geometry Validation */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#111827]">Geometry Validation</h3>
              <Badge tone={validation.overall_color}>
                {validation.overall_color === "green" && <CheckCircle2 className="h-3 w-3 mr-1" />}
                {validation.overall_color === "yellow" && <AlertTriangle className="h-3 w-3 mr-1" />}
                {validation.overall_color === "red" && <XCircle className="h-3 w-3 mr-1" />}
                {validation.status}
              </Badge>
            </div>
            <div className="text-xs text-[#4B5563]">
              Passed: <strong>{validation.passed_checks}</strong> · Warnings: <strong>{validation.warning_count}</strong> · Errors: <strong>{validation.error_count}</strong>
            </div>
            <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
              {validation.issues.map((iss, idx) => (
                <div
                  key={idx}
                  className={`rounded border px-2.5 py-1.5 text-[11px] ${
                    iss.severity === "red"
                      ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                      : iss.severity === "yellow"
                      ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
                      : "border-[#A7F3D0] bg-[#ECFDF5] text-[#14532D]"
                  }`}
                >
                  {iss.message}
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#111827]">Room Inspector</h3>
            {!selectedRoom ? (
              <p className="text-xs text-[#5B6470]">Select a room on the 2D plan to inspect or modify its dimensions.</p>
            ) : (
              <div className="space-y-3">
                <Input
                  label="Room Label"
                  value={selectedRoom.name}
                  onChange={(e) => updateRoom(selectedRoom.id, { name: e.target.value })}
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <Input
                    label="Width (ft)"
                    type="number"
                    step="0.5"
                    min="3"
                    value={selectedRoom.width}
                    onChange={(e) => updateRoom(selectedRoom.id, { width: parseFloat(e.target.value) || 4 })}
                  />
                  <Input
                    label="Depth (ft)"
                    type="number"
                    step="0.5"
                    min="3"
                    value={selectedRoom.height}
                    onChange={(e) => updateRoom(selectedRoom.id, { height: parseFloat(e.target.value) || 4 })}
                  />
                  <Input
                    label="X Offset (ft)"
                    type="number"
                    step="0.5"
                    value={selectedRoom.x}
                    onChange={(e) => updateRoom(selectedRoom.id, { x: parseFloat(e.target.value) || 0 })}
                  />
                  <Input
                    label="Y Offset (ft)"
                    type="number"
                    step="0.5"
                    value={selectedRoom.y}
                    onChange={(e) => updateRoom(selectedRoom.id, { y: parseFloat(e.target.value) || 0 })}
                  />
                </div>
                <div className="text-xs text-[#4B5563]">
                  Area: <strong className="text-[#143D2B]">{selectedRoom.area_sqft} sq.ft</strong>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
