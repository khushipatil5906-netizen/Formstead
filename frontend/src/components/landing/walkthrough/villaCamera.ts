import * as THREE from "three";
import type { CameraPathData } from "./types";

// Single adjustable scroll length & camera motion caps
export const SCROLL_VH = 1600;
export const INDOOR_MAX_SPEED = 1.8; // m/s
export const OUTDOOR_MAX_SPEED = 5.0; // m/s
export const CATCHUP_MAX_MULT = 2.5; // smooth ramp up to 2.5x when far behind (NO teleport!)
export const MAX_TURN_RAD_PER_SEC = THREE.MathUtils.degToRad(45);

export function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

export function smoothstep(a: number, b: number, x: number): number {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

export function piecewiseParam(stops: CameraPathData["stops"], p: number): number {
  const n = stops.length;
  if (p <= stops[0].t) return 0;
  if (p >= stops[n - 1].t) return 1;
  for (let i = 0; i < n - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (p >= a.t && p <= b.t) {
      const k = (p - a.t) / Math.max(1e-6, b.t - a.t);
      const e = k * k * (3 - 2 * k);
      return (i + e) / (n - 1);
    }
  }
  return 1;
}

export function interpFov(stops: CameraPathData["stops"], p: number): number {
  if (p <= stops[0].t) return stops[0].fov;
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (p >= a.t && p <= b.t) {
      const k = (p - a.t) / Math.max(1e-4, b.t - a.t);
      const e = k * k * (3 - 2 * k);
      return a.fov + (b.fov - a.fov) * e;
    }
  }
  return stops[stops.length - 1].fov;
}

export interface CameraRig {
  posCurve: THREE.CatmullRomCurve3;
  lookCurve: THREE.CatmullRomCurve3;
  arcLut: Float32Array;
  lutSteps: number;
  totalLen: number;
  tourStops: { room: string; v: THREE.Vector3 }[];
}

export function createCameraRig(pathData: CameraPathData): CameraRig {
  const posCurve = new THREE.CatmullRomCurve3(
    pathData.stops.map((s) => new THREE.Vector3(...s.pos)),
    false,
    "catmullrom",
    0.18
  );
  const lookCurve = new THREE.CatmullRomCurve3(
    pathData.stops.map((s) => new THREE.Vector3(...s.look)),
    false,
    "catmullrom",
    0.22
  );

  // Sample cumulative distance along p in [0, 1] so st.p advances strictly at real m/s!
  const lutSteps = 400;
  const arcLut = new Float32Array(lutSteps + 1);
  const prev = new THREE.Vector3();
  const curr = new THREE.Vector3();
  posCurve.getPoint(piecewiseParam(pathData.stops, 0), prev);
  for (let i = 1; i <= lutSteps; i++) {
    const p = i / lutSteps;
    posCurve.getPoint(piecewiseParam(pathData.stops, p), curr);
    arcLut[i] = arcLut[i - 1] + curr.distanceTo(prev);
    prev.copy(curr);
  }

  const tourStops = pathData.stops
    .filter((s) => s.t >= 0.22 && s.t <= 0.92)
    .map((s) => ({ room: s.room, v: new THREE.Vector3(...s.pos) }));

  return {
    posCurve,
    lookCurve,
    arcLut,
    lutSteps,
    totalLen: arcLut[lutSteps],
    tourStops,
  };
}

export function sampleSafeTargets(
  rig: CameraRig,
  stops: CameraPathData["stops"],
  p: number,
  aspect: number,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3,
  tmpDelta: THREE.Vector3
) {
  if (p <= 0.14) {
    // Locked ~40 deg from vertical opening view (zero pole flip!)
    outPos.set(0.0, 44.0, 36.8);
    outLook.set(0.0, -1.0, -1.0);
  } else {
    const u = piecewiseParam(stops, p);
    rig.posCurve.getPoint(u, outPos);
    rig.lookCurve.getPoint(u, outLook);
  }
  if (aspect < 1.0 && (p <= 0.16 || p >= 0.93)) {
    const factor = Math.min(2.05, 1.08 / Math.max(0.4, aspect));
    tmpDelta.copy(outPos).sub(outLook).multiplyScalar(factor);
    outPos.copy(outLook).add(tmpDelta);
  }
}

export function advanceProgressCapped(
  rig: CameraRig,
  currentP: number,
  targetP: number,
  dt: number,
  reducedMotion: boolean
): { nextP: number; speedMps: number; mult: number } {
  const diffP = targetP - currentP;
  if (Math.abs(diffP) < 1e-5) {
    return { nextP: targetP, speedMps: 0, mult: 1 };
  }

  // Smoothly ramp speed up to 2.5x when far behind (NO teleport / NO blink!)
  const absDiff = Math.abs(diffP);
  const catchup = reducedMotion ? CATCHUP_MAX_MULT : 1 + (CATCHUP_MAX_MULT - 1) * smoothstep(0.02, 0.14, absDiff);
  const isIndoor = currentP >= 0.25 && currentP <= 0.79;
  const baseCap = isIndoor ? INDOOR_MAX_SPEED : OUTDOOR_MAX_SPEED;
  const maxMeters = baseCap * catchup * dt;

  // Estimate local ds/dp around currentP from arcLut (minimum floor so stationary hold sections still advance!)
  const idx = Math.min(rig.lutSteps - 1, Math.max(0, Math.floor(currentP * rig.lutSteps)));
  const localDs = (rig.arcLut[idx + 1] - rig.arcLut[idx]) * rig.lutSteps; // metres per unit p
  const effectiveDs = Math.max(40, localDs); // table/plan/pause segments glide cleanly at <= ~0.12 p/s * mult

  const maxDp = maxMeters / effectiveDs;
  const stepP = Math.sign(diffP) * Math.min(absDiff, maxDp);
  const nextP = clamp01(currentP + stepP);
  const actualMeters = Math.abs(stepP) * localDs;
  return {
    nextP,
    speedMps: dt > 1e-5 ? actualMeters / dt : 0,
    mult: catchup,
  };
}

export function resolveRoomLabel(rig: CameraRig, p: number, camPos: THREE.Vector3, debugMode: "walk" | "top-gf" | "top-uf"): string {
  if (debugMode !== "walk") {
    return debugMode === "top-gf" ? "Debug Top — Ground Floor" : "Debug Top — Upper Floor";
  }
  if (p < 0.08) return "Architect Table";
  if (p <= 0.14) return "Ground Plan";
  if (p < 0.22) return "Rising Model";
  if (p >= 0.92) return "Scale Model";
  let bestDist = Infinity;
  let bestRoom = rig.tourStops[0]?.room || "Main Entrance";
  for (const s of rig.tourStops) {
    const d = camPos.distanceToSquared(s.v);
    if (d < bestDist) {
      bestDist = d;
      bestRoom = s.room;
    }
  }
  return bestRoom;
}
