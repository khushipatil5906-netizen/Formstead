"use client";

import React, { useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Eye, Moon, Sun } from "lucide-react";
import type { FloorPlanData, MaterialItem, RoomNode } from "@/lib/types";
import { Button, Card } from "@/components/ui/Primitives";

interface Props {
  floorPlan: FloorPlanData;
  materials: Record<string, MaterialItem>;
  onSwitchTo2D?: () => void;
}

const SCALE = 0.25; // 1 ft = 0.25 Three.js units

function Room3D({
  room,
  materials,
  viewMode,
}: {
  room: RoomNode;
  materials: Record<string, MaterialItem>;
  viewMode: "exterior" | "interior";
}) {
  const floorH = 10.5 * SCALE;
  const wallH = 9.8 * SCALE;
  const slabT = 0.5 * SCALE;
  const wallT = 0.45 * SCALE;

  const yBase = room.floor * floorH;
  const w = room.width * SCALE;
  const d = room.height * SCALE;
  const cx = (room.x + room.width / 2) * SCALE;
  const cz = (room.y + room.height / 2) * SCALE;

  const floorColor =
    room.room_type === "kitchen"
      ? materials.kitchen?.color_hex || "#D9D6CE"
      : room.room_type === "bathroom"
      ? materials.bathroom?.color_hex || "#CBD2CE"
      : room.room_type === "parking"
      ? "#9CA3AF"
      : materials.flooring?.color_hex || "#E6E2D8";

  const wallColor =
    viewMode === "exterior"
      ? materials.exterior?.color_hex || "#F1EFE9"
      : materials.wall_finishes?.color_hex || "#F5F3EE";

  const winColor = materials.doors_windows?.color_hex || "#3B6E8C";

  const isOpenZone = room.room_type === "parking" || room.room_type === "balcony";
  const effectiveWallH = room.room_type === "balcony" ? wallH * 0.36 : wallH;

  return (
    <group position={[cx, yBase, cz]}>
      {/* Floor Slab */}
      <mesh position={[0, slabT / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[w, slabT, d]} />
        <meshStandardMaterial
          color={floorColor}
          roughness={materials.flooring?.roughness ?? 0.4}
        />
      </mesh>

      {/* Walls (4 sides, lower if balcony, open front if parking) */}
      {!isOpenZone && (
        <>
          {/* North Wall */}
          <mesh position={[0, slabT + effectiveWallH / 2, -d / 2 + wallT / 2]} castShadow receiveShadow>
            <boxGeometry args={[w, effectiveWallH, wallT]} />
            <meshStandardMaterial color={wallColor} roughness={0.75} />
          </mesh>
          {/* South Wall */}
          <mesh position={[0, slabT + effectiveWallH / 2, d / 2 - wallT / 2]} castShadow receiveShadow>
            <boxGeometry args={[w, effectiveWallH, wallT]} />
            <meshStandardMaterial color={wallColor} roughness={0.75} />
          </mesh>
          {/* West Wall */}
          <mesh position={[-w / 2 + wallT / 2, slabT + effectiveWallH / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[wallT, effectiveWallH, d]} />
            <meshStandardMaterial color={wallColor} roughness={0.75} />
          </mesh>
          {/* East Wall */}
          <mesh position={[w / 2 - wallT / 2, slabT + effectiveWallH / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[wallT, effectiveWallH, d]} />
            <meshStandardMaterial color={wallColor} roughness={0.75} />
          </mesh>
        </>
      )}

      {room.room_type === "balcony" && (
        <mesh position={[0, slabT + effectiveWallH / 2, -d / 2 + wallT / 2]} castShadow>
          <boxGeometry args={[w, effectiveWallH, wallT * 0.8]} />
          <meshStandardMaterial color={winColor} roughness={0.3} metalness={0.2} />
        </mesh>
      )}

      {/* Openings Visual Accents */}
      {room.openings?.map((op) => {
        const ow = Math.min(op.width_ft * SCALE, w * 0.7);
        const oh = op.type === "door" ? effectiveWallH * 0.72 : effectiveWallH * 0.42;
        const oy = op.type === "door" ? slabT + oh / 2 : slabT + effectiveWallH * 0.55;
        const matColor = op.type === "door" ? "#5C4033" : "#60A5FA";

        if (op.wall === "north" || op.wall === "south") {
          const zPos = op.wall === "north" ? -d / 2 : d / 2;
          return (
            <mesh key={op.id} position={[0, oy, zPos]}>
              <boxGeometry args={[ow, oh, wallT * 1.25]} />
              <meshStandardMaterial color={matColor} transparent opacity={op.type === "window" ? 0.65 : 0.95} />
            </mesh>
          );
        }
        const xPos = op.wall === "west" ? -w / 2 : w / 2;
        return (
          <mesh key={op.id} position={[xPos, oy, 0]}>
            <boxGeometry args={[wallT * 1.25, oh, ow]} />
            <meshStandardMaterial color={matColor} transparent opacity={op.type === "window" ? 0.65 : 0.95} />
          </mesh>
        );
      })}
    </group>
  );
}

export function Model3DViewer({ floorPlan, materials, onSwitchTo2D }: Props) {
  const [lightMode, setLightMode] = useState<"daylight" | "evening">("daylight");
  const [viewMode, setViewMode] = useState<"exterior" | "interior">("exterior");
  const [floorFilter, setFloorFilter] = useState<number | "all">("all");

  const center = useMemo(() => {
    return [
      (floorPlan.plot_width_ft * SCALE) / 2,
      0,
      (floorPlan.plot_depth_ft * SCALE) / 2,
    ] as [number, number, number];
  }, [floorPlan.plot_width_ft, floorPlan.plot_depth_ft]);

  const visibleRooms = useMemo(() => {
    if (floorFilter === "all") return floorPlan.rooms;
    return floorPlan.rooms.filter((r) => r.floor === floorFilter);
  }, [floorPlan.rooms, floorFilter]);

  const maxFloor = useMemo(() => {
    return Math.max(0, ...visibleRooms.map((r) => r.floor));
  }, [visibleRooms]);

  const roofBounds = useMemo(() => {
    const topRooms = visibleRooms.filter((r) => r.floor === maxFloor && r.room_type !== "balcony");
    if (topRooms.length === 0) return null;
    const minX = Math.min(...topRooms.map((r) => r.x));
    const minY = Math.min(...topRooms.map((r) => r.y));
    const maxX = Math.max(...topRooms.map((r) => r.x + r.width));
    const maxY = Math.max(...topRooms.map((r) => r.y + r.height));
    return {
      cx: ((minX + maxX) / 2) * SCALE,
      cz: ((minY + maxY) / 2) * SCALE,
      w: (maxX - minX + 1.5) * SCALE,
      d: (maxY - minY + 1.5) * SCALE,
      y: (maxFloor + 1) * 10.5 * SCALE,
    };
  }, [visibleRooms, maxFloor]);

  return (
    <Card className="overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E6E1] bg-[#F3F5F2] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setFloorFilter("all")}
            className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
              floorFilter === "all" ? "bg-[#143D2B] text-white" : "bg-white text-[#374151] border border-[#D4D9D3]"
            }`}
          >
            All Floors
          </button>
          {Array.from({ length: floorPlan.floors_count }).map((_, idx) => (
            <button
              key={idx}
              onClick={() => setFloorFilter(idx)}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                floorFilter === idx ? "bg-[#143D2B] text-white" : "bg-white text-[#374151] border border-[#D4D9D3]"
              }`}
            >
              {idx === 0 ? "Ground" : `Floor ${idx}`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={viewMode === "exterior" ? "primary" : "outline"}
            onClick={() => setViewMode("exterior")}
          >
            <Eye className="h-3.5 w-3.5" /> Exterior
          </Button>
          <Button
            size="sm"
            variant={viewMode === "interior" ? "primary" : "outline"}
            onClick={() => setViewMode("interior")}
          >
            Interior Cutaway
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setLightMode((m) => (m === "daylight" ? "evening" : "daylight"))}
          >
            {lightMode === "daylight" ? (
              <>
                <Sun className="h-3.5 w-3.5 text-[#D97706]" /> Daylight
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-[#3B6E8C]" /> Evening
              </>
            )}
          </Button>
          {onSwitchTo2D && (
            <Button size="sm" variant="outline" onClick={onSwitchTo2D}>
              2D Plan
            </Button>
          )}
        </div>
      </div>

      {/* 3D Viewport */}
      <div
        className={`h-[560px] w-full relative ${
          lightMode === "daylight" ? "bg-[#DCE7EE]" : "bg-[#111827]"
        }`}
      >
        <Canvas
          shadows
          camera={{
            position: [center[0] + 16, 14, center[2] + 18],
            fov: 45,
          }}
        >
          <color attach="background" args={[lightMode === "daylight" ? "#DCE7EE" : "#111827"]} />
          <ambientLight intensity={lightMode === "daylight" ? 0.65 : 0.25} />
          <directionalLight
            position={[25, 32, 18]}
            intensity={lightMode === "daylight" ? 1.3 : 0.45}
            color={lightMode === "daylight" ? "#FFFDF8" : "#93C5FD"}
            castShadow
          />
          {lightMode === "evening" && (
            <pointLight position={[center[0], 4, center[2]]} intensity={25} color="#FDE68A" distance={24} />
          )}

          {/* Plot Ground Plane */}
          <mesh position={[center[0], -0.06, center[2]]} receiveShadow>
            <boxGeometry args={[floorPlan.plot_width_ft * SCALE, 0.12, floorPlan.plot_depth_ft * SCALE]} />
            <meshStandardMaterial color={lightMode === "daylight" ? "#C8D3C5" : "#27302A"} roughness={0.95} />
          </mesh>

          {/* Rooms */}
          {visibleRooms.map((r) => (
            <Room3D key={r.id} room={r} materials={materials} viewMode={viewMode} />
          ))}

          {/* Roof Slab (hidden in interior cutaway mode) */}
          {viewMode === "exterior" && roofBounds && (
            <mesh position={[roofBounds.cx, roofBounds.y, roofBounds.cz]} castShadow receiveShadow>
              <boxGeometry args={[roofBounds.w, 0.18, roofBounds.d]} />
              <meshStandardMaterial color="#143D2B" roughness={0.6} />
            </mesh>
          )}

          <OrbitControls target={center} enableDamping dampingFactor={0.08} />
        </Canvas>

        <div className="pointer-events-none absolute bottom-3 left-3 rounded bg-white/90 px-3 py-1.5 text-[11px] text-[#111827] border border-[#E2E6E1]">
          Drag to orbit · Scroll to zoom · Right-click to pan · Synced with 2D Plan &amp; Material Studio
        </div>
      </div>
    </Card>
  );
}
