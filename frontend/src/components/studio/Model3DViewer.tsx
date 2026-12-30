"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  Line,
  OrbitControls,
  Sky,
  useGLTF,
} from "@react-three/drei";
import * as THREE from "three";
import {
  Eye,
  Layers,
  Moon,
  Sun,
  Sunrise,
  Zap,
} from "lucide-react";
import type { FloorPlanData, MaterialItem, MEPData, RoomNode } from "@/lib/types";
import { WebGLErrorBoundary } from "./WebGLErrorBoundary";

interface Props {
  floorPlan: FloorPlanData;
  materials: Record<string, MaterialItem>;
  mep?: MEPData;
  onSwitchTo2D?: () => void;
}

const SCALE = 0.25; // 1 ft = 0.25 Three.js units

type LightMode = "daylight" | "golden" | "evening";

function usePBRTexture(path: string, repeatX = 2, repeatY = 2, isColor = true) {
  const texture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(path);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [path, repeatX, repeatY, isColor]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return texture;
}

function GLBProp({
  url,
  position,
  rotation = [0, 0, 0],
  targetSize = 1.1,
}: {
  url: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  targetSize?: number;
}) {
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const s = targetSize / maxDim;
    clone.scale.setScalar(s);
    clone.position.set(-center.x * s, -box.min.y * s, -center.z * s);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [scene, targetSize]);

  return (
    <group position={position} rotation={rotation}>
      <primitive object={cloned} />
    </group>
  );
}

class PropBoundary extends React.Component<{ children: React.ReactNode }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() {
    return { err: true };
  }
  render() {
    return this.state.err ? null : this.props.children;
  }
}

function ArchitecturalRoom({
  room,
  materials,
  viewMode,
  lightMode,
  xrayMep,
  explodeFactor,
  textures,
}: {
  room: RoomNode;
  materials: Record<string, MaterialItem>;
  viewMode: "exterior" | "interior";
  lightMode: LightMode;
  xrayMep: boolean;
  explodeFactor: number;
  textures: {
    travertine: THREE.Texture;
    concrete: THREE.Texture;
    concreteNormal: THREE.Texture;
    concreteRoughness: THREE.Texture;
    teak: THREE.Texture;
    tiles: THREE.Texture;
    granite: THREE.Texture;
  };
}) {
  const floorH = 10.5 * SCALE;
  const wallH = 9.8 * SCALE;
  const slabT = 0.55 * SCALE;
  const wallT = 0.45 * SCALE;

  // Explode lifts higher floors vertically
  const explodeY = room.floor * explodeFactor * 2.6;
  const yBase = room.floor * floorH + explodeY;
  const w = room.width * SCALE;
  const d = room.height * SCALE;
  const cx = (room.x + room.width / 2) * SCALE;
  const cz = (room.y + room.height / 2) * SCALE;

  const isParking = room.room_type === "parking";
  const isBalcony = room.room_type === "balcony";
  const isEvening = lightMode === "evening";
  const isGolden = lightMode === "golden";

  const floorTex = isParking
    ? textures.granite
    : room.room_type === "bathroom" || room.room_type === "kitchen"
    ? textures.tiles
    : textures.travertine;

  const floorColor = isParking
    ? "#A6A39D"
    : room.room_type === "kitchen"
    ? materials.kitchen?.color_hex || "#DDD8CE"
    : room.room_type === "bathroom"
    ? materials.bathroom?.color_hex || "#CFD4CE"
    : materials.flooring?.color_hex || "#E6DFD3";

  const wallColor =
    viewMode === "exterior"
      ? materials.exterior?.color_hex || "#EAE4DA"
      : materials.wall_finishes?.color_hex || "#F2EFE9";

  const wallOpacity = xrayMep ? 0.14 : viewMode === "interior" ? 0.88 : 1;
  const wallTransparent = xrayMep || viewMode === "interior";

  const effectiveWallH = isBalcony ? wallH * 0.35 : wallH;

  // Subtle deterministic furniture prop per room type
  const propUrl =
    room.room_type === "living"
      ? "/assets/models/coffee-table.glb"
      : room.room_type === "dining"
      ? "/assets/models/dining-table.glb"
      : room.room_type === "bedroom"
      ? "/assets/models/wardrobe.glb"
      : room.room_type === "kitchen"
      ? "/assets/models/kitchen-base.glb"
      : isParking
      ? "/assets/models/suv-luxury.glb"
      : null;

  const propTargetSize = isParking
    ? Math.min(w, d) * 0.78
    : room.room_type === "dining"
    ? Math.min(w, d) * 0.48
    : room.room_type === "kitchen"
    ? Math.min(w, d) * 0.56
    : Math.min(w, d) * 0.36;

  return (
    <group position={[cx, yBase, cz]}>
      {/* Structural Slab with subtle cantilevered overhang */}
      <mesh position={[0, slabT / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[w + 0.08, slabT, d + 0.08]} />
        <meshStandardMaterial
          map={floorTex}
          color={floorColor}
          roughness={isParking ? 0.82 : 0.42}
          metalness={0.04}
        />
      </mesh>

      {/* Recessed Shadow Reveal Plinth under Ground Floor */}
      {room.floor === 0 && !isParking && (
        <mesh position={[0, -0.1, 0]} receiveShadow>
          <boxGeometry args={[w - 0.1, 0.2, d - 0.1]} />
          <meshStandardMaterial color="#3A3835" roughness={0.9} />
        </mesh>
      )}

      {/* Walls (4 sides with architectural coping) */}
      {!isParking && !isBalcony && (
        <group>
          {/* North */}
          <mesh
            position={[0, slabT + effectiveWallH / 2, -d / 2 + wallT / 2]}
            castShadow={!xrayMep}
            receiveShadow
          >
            <boxGeometry args={[w, effectiveWallH, wallT]} />
            <meshStandardMaterial
              map={xrayMep ? null : textures.concrete}
              normalMap={xrayMep ? null : textures.concreteNormal}
              normalScale={new THREE.Vector2(0.18, 0.18)}
              roughnessMap={xrayMep ? null : textures.concreteRoughness}
              color={wallColor}
              roughness={0.78}
              transparent={wallTransparent}
              opacity={wallOpacity}
            />
          </mesh>
          {/* South */}
          <mesh
            position={[0, slabT + effectiveWallH / 2, d / 2 - wallT / 2]}
            castShadow={!xrayMep}
            receiveShadow
          >
            <boxGeometry args={[w, effectiveWallH, wallT]} />
            <meshStandardMaterial
              map={xrayMep ? null : textures.concrete}
              normalMap={xrayMep ? null : textures.concreteNormal}
              normalScale={new THREE.Vector2(0.18, 0.18)}
              roughnessMap={xrayMep ? null : textures.concreteRoughness}
              color={wallColor}
              roughness={0.78}
              transparent={wallTransparent}
              opacity={wallOpacity}
            />
          </mesh>
          {/* West */}
          <mesh
            position={[-w / 2 + wallT / 2, slabT + effectiveWallH / 2, 0]}
            castShadow={!xrayMep}
            receiveShadow
          >
            <boxGeometry args={[wallT, effectiveWallH, d]} />
            <meshStandardMaterial
              map={xrayMep ? null : textures.concrete}
              normalMap={xrayMep ? null : textures.concreteNormal}
              normalScale={new THREE.Vector2(0.18, 0.18)}
              color={wallColor}
              roughness={0.78}
              transparent={wallTransparent}
              opacity={wallOpacity}
            />
          </mesh>
          {/* East */}
          <mesh
            position={[w / 2 - wallT / 2, slabT + effectiveWallH / 2, 0]}
            castShadow={!xrayMep}
            receiveShadow
          >
            <boxGeometry args={[wallT, effectiveWallH, d]} />
            <meshStandardMaterial
              map={xrayMep ? null : textures.concrete}
              normalMap={xrayMep ? null : textures.concreteNormal}
              normalScale={new THREE.Vector2(0.18, 0.18)}
              color={wallColor}
              roughness={0.78}
              transparent={wallTransparent}
              opacity={wallOpacity}
            />
          </mesh>

          {/* Warm teak soffit trim line along upper exterior wall edge */}
          {!xrayMep && (
            <mesh position={[0, slabT + effectiveWallH - 0.06, d / 2 + 0.04]} castShadow>
              <boxGeometry args={[w + 0.12, 0.1, 0.12]} />
              <meshStandardMaterial map={textures.teak} color="#9C6B3F" roughness={0.62} />
            </mesh>
          )}
        </group>
      )}

      {/* Balcony Frameless Glass Balustrade + Teak Handrail */}
      {isBalcony && (
        <group>
          <mesh position={[0, slabT + effectiveWallH / 2, -d / 2 + wallT * 0.4]}>
            <boxGeometry args={[w, effectiveWallH, 0.04]} />
            <meshPhysicalMaterial
              color="#A5C2D6"
              transparent
              opacity={0.42}
              roughness={0.08}
              metalness={0.1}
              reflectivity={0.9}
            />
          </mesh>
          <mesh position={[0, slabT + effectiveWallH, -d / 2 + wallT * 0.4]}>
            <boxGeometry args={[w + 0.06, 0.05, 0.08]} />
            <meshStandardMaterial map={textures.teak} color="#6E4726" roughness={0.55} />
          </mesh>
        </group>
      )}

      {/* Parking Canopy Pergola Columns */}
      {isParking && !xrayMep && (
        <group>
          {[
            [-w / 2 + 0.16, -d / 2 + 0.16],
            [w / 2 - 0.16, -d / 2 + 0.16],
            [-w / 2 + 0.16, d / 2 - 0.16],
            [w / 2 - 0.16, d / 2 - 0.16],
          ].map(([px, pz], idx) => (
            <mesh key={idx} position={[px, slabT + wallH * 0.46, pz]} castShadow>
              <boxGeometry args={[0.18, wallH * 0.92, 0.18]} />
              <meshStandardMaterial color="#2C2A27" roughness={0.6} metalness={0.3} />
            </mesh>
          ))}
        </group>
      )}

      {/* Recessed Bronze-Framed Openings (Doors & Glowing Windows) */}
      {room.openings?.map((op) => {
        const ow = Math.min(op.width_ft * SCALE, (op.wall === "north" || op.wall === "south" ? w : d) * 0.68);
        const oh = op.type === "door" ? effectiveWallH * 0.78 : effectiveWallH * 0.5;
        const oy = op.type === "door" ? slabT + oh / 2 : slabT + effectiveWallH * 0.54;
        const isNS = op.wall === "north" || op.wall === "south";
        const zPos = op.wall === "north" ? -d / 2 : op.wall === "south" ? d / 2 : 0;
        const xPos = op.wall === "west" ? -w / 2 : op.wall === "east" ? w / 2 : 0;
        const rotY = isNS ? 0 : Math.PI / 2;

        return (
          <group key={op.id} position={[xPos, oy, zPos]} rotation={[0, rotY, 0]}>
            {/* Outer Dark Bronze Frame */}
            <mesh>
              <boxGeometry args={[ow + 0.14, oh + 0.12, wallT * 1.18]} />
              <meshStandardMaterial color="#2A2622" roughness={0.38} metalness={0.65} />
            </mesh>
            {/* Inner Glazing or Burma Teak Door Leaf */}
            {op.type === "door" ? (
              <mesh position={[0, 0, 0.01]}>
                <boxGeometry args={[ow, oh, wallT * 1.24]} />
                <meshStandardMaterial
                  map={textures.teak}
                  color="#7C512D"
                  roughness={0.55}
                />
              </mesh>
            ) : (
              <mesh position={[0, 0, 0.01]}>
                <boxGeometry args={[ow, oh, wallT * 1.26]} />
                <meshPhysicalMaterial
                  color={isEvening ? "#F5BE74" : isGolden ? "#EBC390" : "#6D93B0"}
                  emissive={isEvening ? "#E59846" : isGolden ? "#B87A3A" : "#000000"}
                  emissiveIntensity={isEvening ? 1.15 : isGolden ? 0.35 : 0}
                  roughness={0.12}
                  metalness={0.18}
                  transparent
                  opacity={isEvening ? 0.92 : 0.72}
                />
              </mesh>
            )}
            {/* Center Mullion */}
            {op.type === "window" && (
              <mesh position={[0, 0, 0.02]}>
                <boxGeometry args={[0.045, oh, wallT * 1.3]} />
                <meshStandardMaterial color="#1F1C19" roughness={0.4} metalness={0.7} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Warm interior glow pool in Evening/Golden mode */}
      {(isEvening || isGolden) && (room.room_type === "living" || room.room_type === "dining") && (
        <pointLight
          position={[0, slabT + effectiveWallH * 0.65, 0]}
          intensity={isEvening ? 2.8 : 0.9}
          distance={w * 2.4}
          decay={2}
          color="#FFB86B"
        />
      )}

      {/* Lazy-Loaded Real GLB Furniture & Car Props */}
      {propUrl && (
        <PropBoundary>
          <Suspense fallback={null}>
            <GLBProp
              url={propUrl}
              position={[
                room.room_type === "wardrobe" ? -w * 0.25 : 0,
                slabT,
                room.room_type === "kitchen" ? -d * 0.22 : 0,
              ]}
              targetSize={propTargetSize}
            />
          </Suspense>
        </PropBoundary>
      )}
    </group>
  );
}

function MEP3DOverlay({
  mep,
  floorFilter,
  explodeFactor,
}: {
  mep: MEPData;
  floorFilter: number | "all";
  explodeFactor: number;
}) {
  const floorH = 10.5 * SCALE;
  const groups = [
    { key: "elec", data: mep.electrical, color: "#EF4444", yOff: 0.7 },
    { key: "water", data: mep.water_supply, color: "#38BDF8", yOff: 0.42 },
    { key: "drain", data: mep.drainage, color: "#22C55E", yOff: 0.22 },
  ];

  return (
    <group>
      {groups.map((g) => (
        <group key={g.key}>
          {g.data.routes
            .filter((rt) => floorFilter === "all" || rt.floor === floorFilter)
            .map((rt) => {
              const y = rt.floor * floorH + rt.floor * explodeFactor * 2.6 + g.yOff;
              const pts = rt.points.map(([x, z]) => [x * SCALE, y, z * SCALE] as [number, number, number]);
              if (pts.length < 2) return null;
              return (
                <Line
                  key={rt.id}
                  points={pts}
                  color={g.color}
                  lineWidth={2.5}
                  transparent
                  opacity={0.92}
                />
              );
            })}
          {g.data.nodes
            .filter((n) => floorFilter === "all" || n.floor === floorFilter)
            .map((n) => {
              const y = n.floor * floorH + n.floor * explodeFactor * 2.6 + g.yOff;
              return (
                <mesh key={n.id} position={[n.x * SCALE, y, n.y * SCALE]}>
                  <sphereGeometry args={[0.14, 12, 12]} />
                  <meshStandardMaterial
                    color={g.color}
                    emissive={g.color}
                    emissiveIntensity={0.85}
                  />
                </mesh>
              );
            })}
        </group>
      ))}
    </group>
  );
}

function VillaScene({
  floorPlan,
  materials,
  mep,
  lightMode,
  viewMode,
  floorFilter,
  explodeFactor,
  xrayMep,
  sunAngle,
  showRoof,
}: {
  floorPlan: FloorPlanData;
  materials: Record<string, MaterialItem>;
  mep?: MEPData;
  lightMode: LightMode;
  viewMode: "exterior" | "interior";
  floorFilter: number | "all";
  explodeFactor: number;
  xrayMep: boolean;
  sunAngle: number;
  showRoof: boolean;
}) {
  const travertine = usePBRTexture("/assets/textures/travertine.webp", 2, 2);
  const concrete = usePBRTexture("/assets/textures/white_plaster.webp", 2, 1);
  const concreteNormal = usePBRTexture("/assets/textures/concrete_normal.webp", 2, 1, false);
  const concreteRoughness = usePBRTexture("/assets/textures/concrete_roughness.webp", 2, 1, false);
  const teak = usePBRTexture("/assets/textures/teak_wood.webp", 1.5, 1.5);
  const tiles = usePBRTexture("/assets/textures/floor_tiles_02.webp", 2, 2);
  const granite = usePBRTexture("/assets/textures/granite_paving.webp", 2, 2);
  const grass = usePBRTexture("/assets/textures/grass.webp", 6, 6);

  const textures = { travertine, concrete, concreteNormal, concreteRoughness, teak, tiles, granite };

  const plotW = floorPlan.plot_width_ft * SCALE;
  const plotD = floorPlan.plot_depth_ft * SCALE;
  const center: [number, number, number] = [plotW / 2, 0, plotD / 2];

  const visibleRooms = useMemo(() => {
    if (floorFilter === "all") return floorPlan.rooms;
    return floorPlan.rooms.filter((r) => r.floor === floorFilter);
  }, [floorPlan.rooms, floorFilter]);

  const maxFloor = useMemo(() => Math.max(0, ...visibleRooms.map((r) => r.floor)), [visibleRooms]);

  const roofBounds = useMemo(() => {
    const topRooms = visibleRooms.filter((r) => r.floor === maxFloor && r.room_type !== "balcony" && r.room_type !== "parking");
    if (topRooms.length === 0) return null;
    const minX = Math.min(...topRooms.map((r) => r.x));
    const minY = Math.min(...topRooms.map((r) => r.y));
    const maxX = Math.max(...topRooms.map((r) => r.x + r.width));
    const maxY = Math.max(...topRooms.map((r) => r.y + r.height));
    return {
      cx: ((minX + maxX) / 2) * SCALE,
      cz: ((minY + maxY) / 2) * SCALE,
      w: (maxX - minX + 2.4) * SCALE,
      d: (maxY - minY + 2.4) * SCALE,
      y: (maxFloor + 1) * 10.5 * SCALE + (maxFloor + 1) * explodeFactor * 2.6,
    };
  }, [visibleRooms, maxFloor, explodeFactor]);

  // Sun vector from user-controlled azimuth angle
  const rad = (sunAngle * Math.PI) / 180;
  const sunElev = lightMode === "golden" ? 9 : lightMode === "evening" ? 14 : 28;
  const sunPos: [number, number, number] = [
    center[0] + Math.cos(rad) * 32,
    sunElev,
    center[2] + Math.sin(rad) * 32,
  ];

  // Setback dashed line points
  const sb = floorPlan.setbacks;
  const setbackPts: [number, number, number][] = [
    [sb.left_ft * SCALE, 0.04, sb.front_ft * SCALE],
    [(floorPlan.plot_width_ft - sb.right_ft) * SCALE, 0.04, sb.front_ft * SCALE],
    [(floorPlan.plot_width_ft - sb.right_ft) * SCALE, 0.04, (floorPlan.plot_depth_ft - sb.rear_ft) * SCALE],
    [sb.left_ft * SCALE, 0.04, (floorPlan.plot_depth_ft - sb.rear_ft) * SCALE],
    [sb.left_ft * SCALE, 0.04, sb.front_ft * SCALE],
  ];

  return (
    <>
      <color
        attach="background"
        args={[
          lightMode === "evening" ? "#19202B" : lightMode === "golden" ? "#E2CEB8" : "#D6DDE2",
        ]}
      />
      <fog
        attach="fog"
        args={[
          lightMode === "evening" ? "#19202B" : lightMode === "golden" ? "#E2CEB8" : "#D6DDE2",
          38,
          95,
        ]}
      />

      {lightMode !== "evening" && (
        <Sky
          distance={450000}
          sunPosition={sunPos}
          inclination={lightMode === "golden" ? 0.51 : 0.62}
          azimuth={0.25}
          rayleigh={lightMode === "golden" ? 1.8 : 0.65}
          turbidity={lightMode === "golden" ? 8 : 3}
        />
      )}

      {/* Procedural Studio Softbox Environment (no external CDN fetch) */}
      <Environment resolution={256} frames={1} environmentIntensity={lightMode === "evening" ? 0.55 : 0.95}>
        <Lightformer
          form="rect"
          intensity={lightMode === "golden" ? 2.6 : 2.1}
          position={[0, 14, 10]}
          rotation={[Math.PI / 2.6, 0, 0]}
          scale={[28, 16, 1]}
          color={lightMode === "golden" ? "#FFE4C2" : lightMode === "evening" ? "#9BB8DA" : "#FFFFFF"}
        />
        <Lightformer
          form="ring"
          intensity={1.15}
          position={[-14, 8, -10]}
          scale={14}
          color={lightMode === "evening" ? "#5B7CA1" : "#E5EEF4"}
        />
      </Environment>

      <hemisphereLight
        args={[
          lightMode === "evening" ? "#6C8DB5" : lightMode === "golden" ? "#FFE9CC" : "#F5F8FA",
          lightMode === "evening" ? "#2A2B2E" : "#B8AEA0",
          lightMode === "evening" ? 0.55 : 0.95,
        ]}
      />
      <ambientLight intensity={lightMode === "evening" ? 0.25 : 0.35} />
      <directionalLight
        position={sunPos}
        intensity={lightMode === "evening" ? 0.8 : lightMode === "golden" ? 2.25 : 1.85}
        color={lightMode === "evening" ? "#9EBAE0" : lightMode === "golden" ? "#FFD8A8" : "#FFFDF8"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-bias={-0.0004}
      />

      {/* Landscaped Site Plane */}
      <mesh position={[center[0], -0.05, center[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial
          color={lightMode === "evening" ? "#1E2426" : "#CFCAC0"}
          roughness={0.96}
        />
      </mesh>

      {/* Plot Turf Pad */}
      <mesh position={[center[0], -0.01, center[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[plotW + 1.5, plotD + 1.5]} />
        <meshStandardMaterial
          map={grass}
          color={lightMode === "evening" ? "#5A6E58" : "#A9BD98"}
          roughness={0.94}
        />
      </mesh>

      {/* Plot Boundary & Setback Lines */}
      <Line points={setbackPts} color="#D9A86C" lineWidth={1.25} dashed dashSize={0.5} gapSize={0.35} />

      {/* Grounded Ambient Contact Shadows */}
      <ContactShadows
        position={[center[0], 0.01, center[2]]}
        opacity={lightMode === "evening" ? 0.5 : 0.35}
        scale={plotW * 2.2}
        blur={2.1}
        far={12}
      />

      {/* Subtle Exterior Landscape Shrubs in Corners */}
      {!xrayMep && (
        <PropBoundary>
          <Suspense fallback={null}>
            <GLBProp url="/assets/models/shrub.glb" position={[0.9, 0, 0.9]} targetSize={1.3} />
            <GLBProp url="/assets/models/shrub.glb" position={[plotW - 0.9, 0, 0.9]} targetSize={1.5} />
            <GLBProp url="/assets/models/shrub.glb" position={[0.9, 0, plotD - 0.9]} targetSize={1.4} />
          </Suspense>
        </PropBoundary>
      )}

      {/* Architectural Rooms */}
      {visibleRooms.map((room) => (
        <ArchitecturalRoom
          key={room.id}
          room={room}
          materials={materials}
          viewMode={viewMode}
          lightMode={lightMode}
          xrayMep={xrayMep}
          explodeFactor={explodeFactor}
          textures={textures}
        />
      ))}

      {/* Cantilevered Roof Slab with Parapet Coping */}
      {showRoof && viewMode === "exterior" && roofBounds && (
        <group position={[roofBounds.cx, roofBounds.y, roofBounds.cz]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[roofBounds.w, 0.24, roofBounds.d]} />
            <meshStandardMaterial
              map={concrete}
              color="#EFEAE2"
              roughness={0.78}
              transparent={xrayMep}
              opacity={xrayMep ? 0.12 : 1}
            />
          </mesh>
          {/* Warm teak soffit underside */}
          <mesh position={[0, -0.13, 0]}>
            <boxGeometry args={[roofBounds.w - 0.12, 0.04, roofBounds.d - 0.12]} />
            <meshStandardMaterial map={teak} color="#B88454" roughness={0.58} />
          </mesh>
          {/* Full Perimeter Parapet Coping */}
          <mesh position={[0, 0.22, roofBounds.d / 2 - 0.08]} castShadow>
            <boxGeometry args={[roofBounds.w, 0.22, 0.16]} />
            <meshStandardMaterial color="#3A3631" roughness={0.55} metalness={0.25} />
          </mesh>
          <mesh position={[0, 0.22, -roofBounds.d / 2 + 0.08]} castShadow>
            <boxGeometry args={[roofBounds.w, 0.22, 0.16]} />
            <meshStandardMaterial color="#3A3631" roughness={0.55} metalness={0.25} />
          </mesh>
          <mesh position={[roofBounds.w / 2 - 0.08, 0.22, 0]} castShadow>
            <boxGeometry args={[0.16, 0.22, roofBounds.d]} />
            <meshStandardMaterial color="#3A3631" roughness={0.55} metalness={0.25} />
          </mesh>
          <mesh position={[-roofBounds.w / 2 + 0.08, 0.22, 0]} castShadow>
            <boxGeometry args={[0.16, 0.22, roofBounds.d]} />
            <meshStandardMaterial color="#3A3631" roughness={0.55} metalness={0.25} />
          </mesh>
        </group>
      )}

      {/* 3D MEP X-Ray Routing */}
      {xrayMep && mep && (
        <MEP3DOverlay mep={mep} floorFilter={floorFilter} explodeFactor={explodeFactor} />
      )}

      <OrbitControls
        target={[center[0], 1.8, center[2]]}
        enableDamping
        dampingFactor={0.06}
        maxPolarAngle={Math.PI / 2 - 0.04}
        minDistance={6}
        maxDistance={46}
      />
    </>
  );
}

export function Model3DViewer({ floorPlan, materials, mep, onSwitchTo2D }: Props) {
  const [lightMode, setLightMode] = useState<LightMode>("golden");
  const [viewMode, setViewMode] = useState<"exterior" | "interior">("exterior");
  const [floorFilter, setFloorFilter] = useState<number | "all">("all");
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [xrayMep, setXrayMep] = useState(false);
  const [sunAngle, setSunAngle] = useState(42);
  const [showRoof, setShowRoof] = useState(true);

  const center = useMemo(
    () => [(floorPlan.plot_width_ft * SCALE) / 2, 0, (floorPlan.plot_depth_ft * SCALE) / 2] as const,
    [floorPlan.plot_width_ft, floorPlan.plot_depth_ft]
  );

  return (
    <div className="border border-[#1C1B19]/16 bg-[#F7F5F0] overflow-hidden">
      {/* Architectural Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1C1B19]/14 bg-[#EFECE6] px-4 py-3">
        {/* Floor Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFloorFilter("all")}
            className={`px-3 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.1em] border transition-colors cursor-pointer ${
              floorFilter === "all"
                ? "bg-[#1B1E21] text-[#F4F1EB] border-[#1B1E21]"
                : "bg-transparent text-[#605D57] border-[#1C1B19]/18 hover:border-[#1C1B19]"
            }`}
          >
            All Floors
          </button>
          {Array.from({ length: floorPlan.floors_count }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setFloorFilter(idx)}
              className={`px-3 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.1em] border transition-colors cursor-pointer ${
                floorFilter === idx
                  ? "bg-[#1B1E21] text-[#F4F1EB] border-[#1B1E21]"
                  : "bg-transparent text-[#605D57] border-[#1C1B19]/18 hover:border-[#1C1B19]"
              }`}
            >
              {idx === 0 ? "Ground" : `Floor ${idx}`}
            </button>
          ))}
        </div>

        {/* View & Lighting Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode((v) => (v === "exterior" ? "interior" : "exterior"))}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.1em] border transition-colors cursor-pointer ${
              viewMode === "interior"
                ? "bg-[#1B4332] text-[#F4F1EB] border-[#1B4332]"
                : "border-[#1C1B19]/20 text-[#1C1B19] hover:border-[#1B4332]"
            }`}
          >
            <Eye className="h-3 w-3" aria-hidden="true" />
            {viewMode === "exterior" ? "Cutaway" : "Exterior"}
          </button>

          <button
            type="button"
            onClick={() => setShowRoof((r) => !r)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.1em] border transition-colors cursor-pointer ${
              !showRoof
                ? "bg-[#1B1E21] text-[#F4F1EB] border-[#1B1E21]"
                : "border-[#1C1B19]/20 text-[#1C1B19] hover:border-[#1C1B19]"
            }`}
          >
            <Layers className="h-3 w-3" aria-hidden="true" />
            {showRoof ? "Roof On" : "Roof Off"}
          </button>

          {mep && (
            <button
              type="button"
              onClick={() => setXrayMep((x) => !x)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.1em] border transition-colors cursor-pointer ${
                xrayMep
                  ? "bg-[#D9A86C] text-[#1B1E21] border-[#D9A86C]"
                  : "border-[#1C1B19]/20 text-[#1C1B19] hover:border-[#D9A86C]"
              }`}
            >
              <Zap className="h-3 w-3" aria-hidden="true" />
              MEP X-Ray
            </button>
          )}

          {/* 3-State Lighting Cycle */}
          <div className="flex items-center rounded-full border border-[#1C1B19]/20 overflow-hidden">
            {(
              [
                { id: "daylight", label: "Day", icon: Sun },
                { id: "golden", label: "Dusk", icon: Sunrise },
                { id: "evening", label: "Night", icon: Moon },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setLightMode(id)}
                title={label}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.08em] cursor-pointer transition-colors ${
                  lightMode === id ? "bg-[#1B1E21] text-[#D9A86C]" : "text-[#605D57] hover:text-[#1C1B19]"
                }`}
              >
                <Icon className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          {onSwitchTo2D && (
            <button
              type="button"
              onClick={onSwitchTo2D}
              className="px-3 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.1em] border border-[#1C1B19]/20 text-[#1C1B19] hover:bg-[#1C1B19] hover:text-[#F4F1EB] transition-colors cursor-pointer"
            >
              2D Plan
            </button>
          )}
        </div>
      </div>

      {/* 3D Canvas Viewport */}
      <WebGLErrorBoundary fallbackImage="/assets/showcase/11-exploded-view.webp">
        <div className="relative h-[580px] w-full bg-[#1B1E21]">
          <Canvas
            shadows
            dpr={[1, 2]}
            gl={{
              antialias: true,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: lightMode === "evening" ? 1.15 : 1.0,
            }}
            camera={{
              position: [center[0] + 19, 6.2, center[2] + 20],
              fov: 38,
            }}
          >
            <VillaScene
              floorPlan={floorPlan}
              materials={materials}
              mep={mep}
              lightMode={lightMode}
              viewMode={viewMode}
              floorFilter={floorFilter}
              explodeFactor={explodeFactor}
              xrayMep={xrayMep}
              sunAngle={sunAngle}
              showRoof={showRoof}
            />
          </Canvas>

          {/* Subtle Corner Viewfinder Ticks */}
          <div className="pointer-events-none absolute inset-4" aria-hidden="true">
            <span className="absolute top-0 left-0 h-4 w-4 border-t border-l border-[#F4F1EB]/40" />
            <span className="absolute top-0 right-0 h-4 w-4 border-t border-r border-[#F4F1EB]/40" />
            <span className="absolute bottom-0 left-0 h-4 w-4 border-b border-l border-[#F4F1EB]/40" />
            <span className="absolute bottom-0 right-0 h-4 w-4 border-b border-r border-[#F4F1EB]/40" />
          </div>

          {/* Floating Bottom-Left CAD Telemetry */}
          <div className="pointer-events-none absolute bottom-5 left-6 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F4F1EB]/85 bg-[#1B1E21]/65 backdrop-blur-sm border border-[#F4F1EB]/15 px-3 py-1.5">
            DRAG ORBIT · SCROLL ZOOM · {floorPlan.total_built_up_sqft.toLocaleString("en-IN")} SQ.FT ·{" "}
            {lightMode.toUpperCase()}
            {xrayMep ? " · MEP X-RAY" : ""}
          </div>
        </div>
      </WebGLErrorBoundary>

      {/* Bottom Engineering Scrubber Bar (Explode & Solar Azimuth) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-[#1C1B19]/14 bg-[#EFECE6] px-5 py-4">
        <label className="flex items-center gap-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#605D57] w-28 shrink-0">
            Explode Layers
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={explodeFactor}
            onChange={(e) => setExplodeFactor(parseFloat(e.target.value))}
            className="flex-1 accent-[#1B4332] cursor-pointer"
          />
          <span className="font-mono text-[11px] text-[#1C1B19] tabular-nums w-10 text-right">
            {Math.round(explodeFactor * 100)}%
          </span>
        </label>

        <label className="flex items-center gap-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#605D57] w-28 shrink-0">
            Solar Azimuth
          </span>
          <input
            type="range"
            min={0}
            max={360}
            step={1}
            value={sunAngle}
            onChange={(e) => setSunAngle(parseInt(e.target.value, 10))}
            className="flex-1 accent-[#D9A86C] cursor-pointer"
          />
          <span className="font-mono text-[11px] text-[#1C1B19] tabular-nums w-10 text-right">
            {sunAngle}°
          </span>
        </label>
      </div>
    </div>
  );
}
