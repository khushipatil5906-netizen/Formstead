"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Line, OrthographicCamera, PerspectiveCamera } from "@react-three/drei";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import * as THREE from "three";
import { WebGLErrorBoundary } from "@/components/studio/WebGLErrorBoundary";
import type { CameraPathData, FloorPlanData, FurnitureAnchor, VillaDebugMetrics } from "./types";
import {
  createClipPlanes,
  disposeSceneResources,
  prepareSceneMaterials,
} from "./villaMaterials";
import {
  advanceProgressCapped,
  clamp01,
  createCameraRig,
  interpFov,
  MAX_TURN_RAD_PER_SEC,
  resolveRoomLabel,
  sampleSafeTargets,
  SCROLL_VH,
  smoothstep,
} from "./villaCamera";
import { loadFurnitureAnchors } from "./villaFurniture";

export { SCROLL_VH };

declare global {
  interface Window {
    __VILLA_DEBUG__?: VillaDebugMetrics;
  }
}

function buildPlanLineGeometry(plan: FloorPlanData): THREE.BufferGeometry {
  const verts: number[] = [];
  const y = 0.036;
  const pushSeg = (x0: number, z0: number, x1: number, z1: number) => {
    verts.push(x0, y, z0, x1, y, z1);
  };
  for (const [x0, z0, x1, z1] of plan.plot) pushSeg(x0, z0, x1, z1);
  for (const [x0, z0, x1, z1] of plan.walls) pushSeg(x0, z0, x1, z1);
  for (const [x0, z0, x1, z1] of plan.windows) pushSeg(x0, z0, x1, z1);
  for (const [x0, z0, x1, z1] of plan.stairs) pushSeg(x0, z0, x1, z1);
  for (const [x0, z0, x1, z1] of plan.pool) pushSeg(x0, z0, x1, z1);
  for (const d of plan.doors) {
    const [hx, hz] = d.hinge;
    const rad0 = (d.a0 * Math.PI) / 180;
    const rad1 = (d.a1 * Math.PI) / 180;
    pushSeg(hx, hz, hx + Math.cos(rad1) * d.radius, hz + Math.sin(rad1) * d.radius);
    const steps = 16;
    for (let i = 0; i < steps; i++) {
      const t0 = rad0 + ((rad1 - rad0) * i) / steps;
      const t1 = rad0 + ((rad1 - rad0) * (i + 1)) / steps;
      pushSeg(
        hx + Math.cos(t0) * d.radius,
        hz + Math.sin(t0) * d.radius,
        hx + Math.cos(t1) * d.radius,
        hz + Math.sin(t1) * d.radius
      );
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  geo.setDrawRange(0, 0);
  return geo;
}

function buildPlanLabelsTexture(
  plan: FloorPlanData,
  plot: { x: [number, number]; z: [number, number] }
): THREE.CanvasTexture {
  const w = 1024;
  const h = Math.round((w * (plot.z[1] - plot.z[0])) / (plot.x[1] - plot.x[0]));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);

  const toX = (x: number) => ((x - plot.x[0]) / (plot.x[1] - plot.x[0])) * w;
  const toY = (z: number) => ((z - plot.z[0]) / (plot.z[1] - plot.z[0])) * h;

  ctx.fillStyle = "#1E1D1B";
  ctx.font = "600 18px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const lbl of plan.labels) {
    ctx.fillText(lbl.text, toX(lbl.x), toY(lbl.z));
  }

  const nx = toX(plan.northArrow.x);
  const ny = toY(plan.northArrow.z);
  const nLen = (plan.northArrow.len / (plot.z[1] - plot.z[0])) * h;
  ctx.strokeStyle = "#1E1D1B";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(nx, ny, nLen * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(nx, ny + nLen * 0.4);
  ctx.lineTo(nx, ny - nLen * 0.42);
  ctx.lineTo(nx - 12, ny - nLen * 0.16);
  ctx.moveTo(nx, ny - nLen * 0.42);
  ctx.lineTo(nx + 12, ny - nLen * 0.16);
  ctx.stroke();
  ctx.font = "700 24px monospace";
  ctx.fillText("N", nx, ny - nLen * 0.78);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function VillaSceneInner({
  gltfScene,
  pathData,
  planData,
  anchors,
  progressRef,
  snapNonceRef,
  hintElRef,
  fpsElRef,
  debugMode,
  showDebug,
  mobileMode,
  reducedMotion,
  inView,
  onRoomChange,
}: {
  gltfScene: THREE.Group;
  pathData: CameraPathData;
  planData: FloorPlanData;
  anchors: FurnitureAnchor[];
  progressRef: React.MutableRefObject<number>;
  snapNonceRef: React.MutableRefObject<number>;
  hintElRef: React.RefObject<HTMLDivElement | null>;
  fpsElRef: React.RefObject<HTMLDivElement | null>;
  debugMode: "walk" | "top-gf" | "top-uf";
  showDebug: boolean;
  mobileMode: boolean;
  reducedMotion: boolean;
  inView: boolean;
  onRoomChange: (room: string) => void;
}) {
  const { gl, size, camera } = useThree();
  const planes = useMemo(() => createClipPlanes(), []);
  const prepared = useMemo(() => prepareSceneMaterials(gltfScene, planes), [gltfScene, planes]);
  const rig = useMemo(() => createCameraRig(pathData), [pathData]);

  const planGeo = useMemo(() => buildPlanLineGeometry(planData), [planData]);
  const planTex = useMemo(() => buildPlanLabelsTexture(planData, pathData.plot), [planData, pathData.plot]);

  const planLineMatRef = useRef<THREE.LineBasicMaterial>(null);
  const planLabelMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const pencilRef = useRef<THREE.Group>(null);
  const lampSpotRef = useRef<THREE.SpotLight>(null);
  const lampTargetObj = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0, 0);
    return o;
  }, []);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const bgRef = useRef<THREE.Color>(null);

  // Full GPU disposal when leaving / unmounting the walkthrough
  useEffect(() => {
    return () => {
      disposeSceneResources(gltfScene, prepared.clonedMaterials);
      planGeo.dispose();
      planTex.dispose();
    };
  }, [gltfScene, prepared, planGeo, planTex]);

  // Correct resize handling
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.aspect = size.width / Math.max(1, size.height);
      camera.updateProjectionMatrix();
    }
  }, [camera, size.width, size.height]);

  const doorRefs = useRef<{
    mainL: THREE.Object3D | null;
    mainR: THREE.Object3D | null;
    terL: THREE.Object3D | null;
    terR: THREE.Object3D | null;
    terBaseL: number;
    terBaseR: number;
  }>({ mainL: null, mainR: null, terL: null, terR: null, terBaseL: 0, terBaseR: 0 });

  useEffect(() => {
    const mainL = gltfScene.getObjectByName("MainDoor_Left") || null;
    const mainR = gltfScene.getObjectByName("MainDoor_Right") || null;
    const terL = gltfScene.getObjectByName("TerraceDoor_Left") || null;
    const terR = gltfScene.getObjectByName("TerraceDoor_Right") || null;
    doorRefs.current = {
      mainL,
      mainR,
      terL,
      terR,
      terBaseL: terL ? terL.position.x : 0,
      terBaseR: terR ? terR.position.x : 0,
    };
  }, [gltfScene]);

  const debugPtsGF = useMemo(() => {
    return rig.posCurve
      .getPoints(320)
      .filter((pt) => pt.y >= 1.5 && pt.y < 3.6 && Math.abs(pt.x) < 11 && Math.abs(pt.z) < 11.5)
      .map((pt) => [pt.x, 3.3, pt.z] as [number, number, number]);
  }, [rig]);

  const debugPtsUF = useMemo(() => {
    return rig.posCurve
      .getPoints(320)
      .filter((pt) => pt.y >= 3.2 && pt.y < 6.9 && Math.abs(pt.x) < 11 && Math.abs(pt.z) < 11.5)
      .map((pt) => [pt.x, 6.95, pt.z] as [number, number, number]);
  }, [rig]);

  // Continuous camera state — ZERO fade-and-jump teleport! Only "Skip tour" snaps.
  const camState = useRef({
    p: 0,
    pos: new THREE.Vector3(...pathData.stops[0].pos),
    quat: new THREE.Quaternion(),
    fov: pathData.stops[0].fov,
    initialized: false,
    lastSnapNonce: 0,
    speedMps: 0,
  });

  const lastLabelRef = useRef("");
  const fpsAccRef = useRef({ frames: 0, elapsed: 0 });
  const tmpTargetPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTargetLook = useMemo(() => new THREE.Vector3(), []);
  const tmpDelta = useMemo(() => new THREE.Vector3(), []);
  const tmpMat = useMemo(() => new THREE.Matrix4(), []);
  const tmpTargetQuat = useMemo(() => new THREE.Quaternion(), []);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const shadowSize = mobileMode ? 1024 : 2048;

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const st = camState.current;
    const rawP = clamp01(progressRef.current);
    const aspect = state.size.width / Math.max(1, state.size.height);

    if (!st.initialized || snapNonceRef.current !== st.lastSnapNonce) {
      // Only initial mount OR explicit "Skip tour" button may snap directly!
      st.lastSnapNonce = snapNonceRef.current;
      st.p = rawP;
      sampleSafeTargets(rig, pathData.stops, st.p, aspect, st.pos, tmpTargetLook, tmpDelta);
      tmpMat.lookAt(st.pos, tmpTargetLook, upVec);
      st.quat.setFromRotationMatrix(tmpMat);
      st.fov = interpFov(pathData.stops, st.p);
      st.speedMps = 0;
      st.initialized = true;
    } else if (debugMode === "walk") {
      // SINGLE continuous parameter advance with smooth 1.0x -> 2.5x catch-up (NO blink, NO teleport!)
      const { nextP, speedMps, mult } = advanceProgressCapped(rig, st.p, rawP, dt, reducedMotion);
      st.p = nextP;
      st.speedMps = speedMps;

      sampleSafeTargets(rig, pathData.stops, st.p, aspect, st.pos, tmpTargetLook, tmpDelta);
      tmpMat.lookAt(st.pos, tmpTargetLook, upVec);
      tmpTargetQuat.setFromRotationMatrix(tmpMat);
      const maxTurn = MAX_TURN_RAD_PER_SEC * mult * dt;
      if (reducedMotion || st.p <= 0.14) {
        st.quat.copy(tmpTargetQuat);
      } else {
        st.quat.rotateTowards(tmpTargetQuat, maxTurn);
      }
      const targetFov = interpFov(pathData.stops, st.p);
      st.fov += (targetFov - st.fov) * Math.min(1, dt * 8);
    }

    const p = debugMode === "walk" ? st.p : 0.6;

    // ─── Paper & 2D Ground-Floor Plan Draw (8–14%, fade out 14–16.5%) ──────
    const drawFrac = smoothstep(0.08, 0.14, p);
    const planFade = debugMode === "walk" ? 1 - smoothstep(0.14, 0.165, p) : 1;
    const posAttr = planGeo.getAttribute("position") as THREE.BufferAttribute;
    const totalVerts = posAttr.count;
    const drawCount = Math.floor((totalVerts * (debugMode === "walk" ? drawFrac : 1)) / 2) * 2;
    planGeo.setDrawRange(0, drawCount);
    if (planLineMatRef.current) {
      planLineMatRef.current.opacity = planFade;
      planLineMatRef.current.visible = planFade > 0.01 && drawCount > 0;
    }
    if (planLabelMatRef.current) {
      const labelOp = (debugMode === "walk" ? smoothstep(0.11, 0.14, p) : 1) * planFade;
      planLabelMatRef.current.opacity = labelOp;
      planLabelMatRef.current.visible = labelOp > 0.01;
    }

    // Animated drawing pencil rides exact endpoint of drawn plan stroke
    if (pencilRef.current) {
      const active = !reducedMotion && debugMode === "walk" && p >= 0.079 && p <= 0.142 && drawCount >= 2;
      pencilRef.current.visible = active;
      if (active) {
        const tipIdx = Math.min(totalVerts - 1, Math.max(0, drawCount - 1));
        pencilRef.current.position.set(posAttr.getX(tipIdx), 0.04, posAttr.getZ(tipIdx));
      }
    }

    if (hintElRef.current) {
      const hOp = debugMode === "walk" ? 1 - smoothstep(0.005, 0.03, rawP) : 0;
      hintElRef.current.style.opacity = hOp.toFixed(3);
    }

    // Hide what cannot be seen (studio room hidden 0.22..0.92; floors hidden before rise!)
    const roomVisible = debugMode === "walk" && (p < 0.22 || p >= 0.92);
    for (const m of prepared.buckets.room) m.visible = roomVisible;

    // Cross-fade moody desk-lamp lighting -> clean bright daylight villa lighting
    const studioBlend =
      debugMode !== "walk"
        ? 0
        : Math.max(0, Math.min(1, 1 - smoothstep(0.18, 0.24, p) + smoothstep(0.92, 0.98, p)));
    if (lampSpotRef.current) lampSpotRef.current.intensity = studioBlend * 520;
    if (hemiRef.current) hemiRef.current.intensity = 1.15 - studioBlend * 0.65;
    if (sunRef.current) {
      sunRef.current.intensity = 1.25 - studioBlend * 0.88;
      // Single clean lamp shadow on table eliminates shadow-acne moire & stray right-floor triangle!
      sunRef.current.castShadow = debugMode !== "walk" || studioBlend < 0.75;
    }
    if (bgRef.current) {
      bgRef.current.setRGB(
        THREE.MathUtils.lerp(0.80, 0.16, studioBlend),
        THREE.MathUtils.lerp(0.78, 0.15, studioBlend),
        THREE.MathUtils.lerp(0.75, 0.14, studioBlend)
      );
    }

    if (debugMode === "top-gf") {
      planes.site.constant = 50;
      planes.gf.constant = 3.45;
      planes.uf.constant = -5;
      planes.roof.constant = -5;
      prepared.buckets.paper.forEach((m) => (m.visible = false));
      prepared.buckets.site.forEach((m) => (m.visible = true));
      prepared.buckets.gf.forEach((m) => (m.visible = true));
      prepared.buckets.uf.forEach((m) => (m.visible = false));
      prepared.buckets.roof.forEach((m) => (m.visible = false));
    } else if (debugMode === "top-uf") {
      planes.site.constant = 50;
      planes.gf.constant = 50;
      planes.uf.constant = 6.65;
      planes.roof.constant = -5;
      prepared.buckets.paper.forEach((m) => (m.visible = false));
      prepared.buckets.site.forEach((m) => (m.visible = true));
      prepared.buckets.gf.forEach((m) => (m.visible = true));
      prepared.buckets.uf.forEach((m) => (m.visible = true));
      prepared.buckets.roof.forEach((m) => (m.visible = false));
    } else {
      const showPaper = planFade > 0.01;
      for (const m of prepared.buckets.paper) {
        m.visible = showPaper;
        (m.material as THREE.MeshStandardMaterial).opacity = planFade;
      }

      const siteT = smoothstep(0.14, 0.172, p);
      const gfT = smoothstep(0.148, 0.184, p);
      const ufT = smoothstep(0.172, 0.205, p);
      const roofT = smoothstep(0.194, 0.220, p);

      planes.site.constant = siteT > 0.999 ? 50 : -0.05 + siteT * 3.55;
      planes.gf.constant = gfT > 0.999 ? 50 : 0.44 + gfT * 3.22;
      planes.uf.constant = ufT > 0.999 ? 50 : 3.44 + ufT * 3.30;
      planes.roof.constant = roofT > 0.999 ? 50 : 6.64 + roofT * 2.85;

      for (const m of prepared.buckets.site) m.visible = p >= 0.14;
      for (const m of prepared.buckets.gf) m.visible = p >= 0.148;
      for (const m of prepared.buckets.uf) m.visible = p >= 0.172;
      for (const m of prepared.buckets.roof) m.visible = p >= 0.194;
    }

    // ─── Doors synced to SAME continuous st.p ──────────────────────────────
    const [m0, m1] = pathData.doors.mainDoorRange;
    const mainOpen = smoothstep(m0, m0 + 0.025, p) * (1 - smoothstep(m1 - 0.02, m1, p));
    if (doorRefs.current.mainL) doorRefs.current.mainL.rotation.y = mainOpen * (Math.PI * 0.48);
    if (doorRefs.current.mainR) doorRefs.current.mainR.rotation.y = -mainOpen * (Math.PI * 0.48);

    const [t0, t1] = pathData.doors.terraceDoorRange;
    const terOpen = smoothstep(t0, t0 + 0.02, p) * (1 - smoothstep(t1 - 0.015, t1, p));
    if (doorRefs.current.terL) doorRefs.current.terL.position.x = doorRefs.current.terBaseL - terOpen * 1.45;
    if (doorRefs.current.terR) doorRefs.current.terR.position.x = doorRefs.current.terBaseR + terOpen * 1.45;

    const label = resolveRoomLabel(rig, st.p, st.pos, debugMode);
    if (label !== lastLabelRef.current) {
      lastLabelRef.current = label;
      onRoomChange(label);
    }

    if (debugMode === "walk") {
      const cam = state.camera;
      cam.position.copy(st.pos);
      cam.quaternion.copy(st.quat);
      if (cam instanceof THREE.PerspectiveCamera && Math.abs(cam.fov - st.fov) > 0.05) {
        cam.fov = st.fov;
        cam.updateProjectionMatrix();
      }
    }

    // Live FPS counter under ?debug=1 (ref-only DOM write, zero React re-renders)
    if (showDebug && fpsElRef.current) {
      fpsAccRef.current.frames += 1;
      fpsAccRef.current.elapsed += Math.max(0.0001, rawDelta);
      if (fpsAccRef.current.elapsed >= 0.4) {
        const fps = Math.round(fpsAccRef.current.frames / fpsAccRef.current.elapsed);
        fpsElRef.current.textContent = `${fps} FPS · ${gl.info.render.calls} DC · ${Math.round(gl.info.render.triangles / 1000)}k tris`;
        fpsAccRef.current.frames = 0;
        fpsAccRef.current.elapsed = 0;
      }
    }

    // Live real metrics for audit/verification
    window.__VILLA_DEBUG__ = {
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      textures: gl.info.memory.textures,
      geometries: gl.info.memory.geometries,
      p: Number(st.p.toFixed(4)),
      targetP: Number(rawP.toFixed(4)),
      speedMps: Number(st.speedMps.toFixed(2)),
      label,
      inView,
      mobileMode,
      reducedMotion,
      camPos: [Number(st.pos.x.toFixed(2)), Number(st.pos.y.toFixed(2)), Number(st.pos.z.toFixed(2))],
    };
  });

  return (
    <>
      <color ref={bgRef} attach="background" args={[debugMode === "walk" ? "#292624" : "#EFECE6"]} />
      <hemisphereLight ref={hemiRef} args={["#C8D4E2", "#3A3128", debugMode === "walk" ? 0.50 : 1.15]} />
      <directionalLight
        ref={sunRef}
        position={[18, 32, 22]}
        intensity={debugMode === "walk" ? 0.40 : 1.25}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
        shadow-bias={-0.0005}
        shadow-normalBias={0.09}
      />
      <directionalLight position={[-18, 12, 6]} intensity={0.22} color="#B8CBE0" />

      <primitive object={lampTargetObj} />
      <spotLight
        ref={lampSpotRef}
        position={[11.6, 10.2, -7.4]}
        target={lampTargetObj}
        color="#FFD8A1"
        intensity={520}
        angle={1.26}
        penumbra={0.95}
        distance={72}
        decay={1.4}
        castShadow={!mobileMode}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.09}
        shadow-radius={6}
      />

      <primitive object={gltfScene} />

      {/* ?debug=1 furniture footprints (filtered by active floor in Top GF / Top UF views!) */}
      {showDebug &&
        anchors
          .filter((a) => {
            if (debugMode === "top-gf") return a.floor === 0;
            if (debugMode === "top-uf") return a.floor === 1;
            return true;
          })
          .map((a) => {
            const isTop = debugMode !== "walk";
            const yPos = isTop
              ? debugMode === "top-gf"
                ? 3.25
                : 6.90
              : a.pos[1] + a.size[1] * 0.5;
            const col =
              a.category === "rug"
                ? "#4F6F92"
                : a.category === "pendant"
                  ? "#B07D2B"
                  : "#D9480F";
            return (
              <group
                key={a.name}
                position={[a.pos[0], yPos, a.pos[2]]}
                rotation={[0, (a.rotY * Math.PI) / 180, 0]}
              >
                {isTop ? (
                  <mesh rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[a.size[0], a.size[2]]} />
                    <meshBasicMaterial color={col} transparent opacity={a.category === "rug" ? 0.22 : 0.45} side={THREE.DoubleSide} />
                  </mesh>
                ) : (
                  <mesh>
                    <boxGeometry args={[a.size[0], a.size[1], a.size[2]]} />
                    <meshBasicMaterial color={col} wireframe transparent opacity={0.55} />
                  </mesh>
                )}
              </group>
            );
          })}

      {/* Animated drawing pencil riding plan stroke tip (8–14%) */}
      <group ref={pencilRef} visible={false}>
        <group rotation={[0.45, 0, -0.42]}>
          <mesh position={[0, 0.25, 0]} castShadow>
            <coneGeometry args={[0.14, 0.5, 6]} />
            <meshStandardMaterial color="#D6B584" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <coneGeometry args={[0.045, 0.14, 6]} />
            <meshStandardMaterial color="#1F1F22" roughness={0.5} />
          </mesh>
          <mesh position={[0, 2.35, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.14, 3.7, 6]} />
            <meshStandardMaterial color="#C88E3A" roughness={0.58} />
          </mesh>
          <mesh position={[0, 4.3, 0]}>
            <cylinderGeometry args={[0.145, 0.145, 0.25, 10]} />
            <meshStandardMaterial color="#B89B5E" roughness={0.35} metalness={0.65} />
          </mesh>
          <mesh position={[0, 4.55, 0]}>
            <cylinderGeometry args={[0.135, 0.135, 0.28, 10]} />
            <meshStandardMaterial color="#C8827C" roughness={0.9} />
          </mesh>
        </group>
      </group>

      <lineSegments geometry={planGeo}>
        <lineBasicMaterial ref={planLineMatRef} color="#1D1C1A" transparent opacity={0} depthWrite={false} />
      </lineSegments>

      <mesh
        position={[
          (pathData.plot.x[0] + pathData.plot.x[1]) * 0.5,
          0.032,
          (pathData.plot.z[0] + pathData.plot.z[1]) * 0.5,
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={2}
      >
        <planeGeometry
          args={[pathData.plot.x[1] - pathData.plot.x[0], pathData.plot.z[1] - pathData.plot.z[0]]}
        />
        <meshBasicMaterial ref={planLabelMatRef} map={planTex} transparent opacity={0} depthWrite={false} />
      </mesh>

      {debugMode === "walk" && (
        <PerspectiveCamera makeDefault fov={45} near={0.05} far={220} position={pathData.stops[0].pos} />
      )}
      {debugMode === "top-gf" && (
        <>
          <OrthographicCamera makeDefault position={[0.5, 36, 0.5]} rotation={[-Math.PI / 2, 0, 0]} zoom={24} near={0.1} far={100} />
          {debugPtsGF.length > 1 && <Line points={debugPtsGF} color="#D9480F" lineWidth={3.0} />}
        </>
      )}
      {debugMode === "top-uf" && (
        <>
          <OrthographicCamera makeDefault position={[0.5, 36, 0.5]} rotation={[-Math.PI / 2, 0, 0]} zoom={24} near={0.1} far={100} />
          {debugPtsUF.length > 1 && <Line points={debugPtsUF} color="#1B4332" lineWidth={3.0} />}
        </>
      )}
    </>
  );
}

export function VillaWalkthrough({
  initialDebug = "walk",
  showDebug = false,
}: {
  initialDebug?: "walk" | "top-gf" | "top-uf";
  showDebug?: boolean;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const snapNonceRef = useRef(0);
  const hintElRef = useRef<HTMLDivElement>(null);
  const fpsElRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const [pathData, setPathData] = useState<CameraPathData | null>(null);
  const [planData, setPlanData] = useState<FloorPlanData | null>(null);
  const [anchors, setAnchors] = useState<FurnitureAnchor[]>([]);
  const [gltfScene, setGltfScene] = useState<THREE.Group | null>(null);
  const [loadPct, setLoadPct] = useState(5);
  const [roomLabel, setRoomLabel] = useState("Architect Table");
  const [debugMode, setDebugMode] = useState<"walk" | "top-gf" | "top-uf">(showDebug ? initialDebug : "walk");
  const [inView, setInView] = useState(true);
  const [mobileMode, setMobileMode] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Detect lighter mobile mode & OS reduced-motion preference
  useEffect(() => {
    const check = () => {
      const narrow = window.innerWidth < 768;
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      setMobileMode(narrow || coarse);
    };
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(rm.matches);
    const onRm = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    check();
    window.addEventListener("resize", check, { passive: true });
    rm.addEventListener("change", onRm);
    return () => {
      window.removeEventListener("resize", check);
      rm.removeEventListener("change", onRm);
    };
  }, []);

  // Render ONLY while section is visible on screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "100px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Load JSON manifests + MeshOpt-compressed GLB offline
  useEffect(() => {
    const c = new AbortController();
    let active = true;

    async function loadAll() {
      try {
        setLoadPct(15);
        const [cam, plan, anch] = await Promise.all([
          fetch("/assets/villa/camera_path.json", { signal: c.signal }).then((r) => {
            if (!r.ok) throw new Error(`Failed to load camera_path.json (${r.status})`);
            return r.json() as Promise<CameraPathData>;
          }),
          fetch("/assets/villa/floor_plan_lines.json", { signal: c.signal }).then((r) => {
            if (!r.ok) throw new Error(`Failed to load floor_plan_lines.json (${r.status})`);
            return r.json() as Promise<FloorPlanData>;
          }),
          loadFurnitureAnchors(c.signal),
        ]);
        if (!active) return;
        setPathData(cam);
        setPlanData(plan);
        setAnchors(anch);
        setLoadPct(45);

        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        await new Promise<void>((resolve, reject) => {
          loader.load(
            "/assets/villa/villa_shell.glb",
            (gltf) => {
              if (!active) return;
              setGltfScene(gltf.scene);
              setLoadPct(100);
              resolve();
            },
            (evt) => {
              if (evt.total > 0 && active) {
                setLoadPct(45 + Math.round((evt.loaded / evt.total) * 50));
              }
            },
            (err) => reject(err)
          );
        });
      } catch (e) {
        if ((e as Error)?.name !== "AbortError" && active) {
          setError(String((e as Error)?.message || e));
        }
      }
    }
    loadAll();
    return () => {
      active = false;
      c.abort();
    };
  }, []);

  // Scroll listener
  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const max = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = clamp01((window.scrollY - el.offsetTop) / max);
      progressRef.current = p;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(0.01, p).toFixed(4)})`;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Only "Skip tour" may jump directly past the section!
  const skipTour = () => {
    const el = sectionRef.current;
    if (!el) return;
    progressRef.current = 1;
    snapNonceRef.current += 1;
    if (progressBarRef.current) progressBarRef.current.style.transform = "scaleX(1)";
    window.scrollTo({ top: el.offsetTop + el.offsetHeight, behavior: "auto" });
  };

  const ready = Boolean(pathData && planData && gltfScene);

  return (
    <section
      ref={sectionRef}
      style={{ height: `${SCROLL_VH}vh` }}
      className="relative bg-[#1B1E21]"
      aria-label="Formstead greybox villa walkthrough"
    >
      <div ref={stickyRef} className="sticky top-0 h-screen w-full overflow-hidden">
        {error || contextLost ? (
          <div className="h-full w-full flex flex-col items-center justify-center bg-[#1B1E21] text-[#F4F1EB] p-8 text-center gap-4">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#C8C3BA]">
              {contextLost ? "WebGL context lost" : "3D walkthrough unavailable"}
            </p>
            <p className="text-sm text-[#A5A29B] max-w-md">
              {error || "Your browser interrupted the 3D view. Retry to reload the architectural model."}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-full bg-[#F4F1EB] text-[#1B1E21] font-mono text-[10px] uppercase tracking-[0.12em] cursor-pointer"
            >
              Retry 3D view
            </button>
          </div>
        ) : (
          <WebGLErrorBoundary>
            {ready && pathData && planData && gltfScene ? (
              <Canvas
                frameloop={inView ? "always" : "never"}
                shadows
                dpr={mobileMode ? [1, 1.25] : [1, 1.75]}
                camera={{ fov: 45, near: 0.05, far: 220, position: pathData.stops[0].pos }}
                gl={{
                  antialias: !mobileMode,
                  powerPreference: mobileMode ? "low-power" : "high-performance",
                  localClippingEnabled: true,
                  toneMapping: THREE.ACESFilmicToneMapping,
                  toneMappingExposure: 1.0,
                }}
                onCreated={({ gl }) => {
                  gl.domElement.addEventListener("webglcontextlost", (e) => {
                    e.preventDefault();
                    setContextLost(true);
                  });
                }}
              >
                <VillaSceneInner
                  gltfScene={gltfScene}
                  pathData={pathData}
                  planData={planData}
                  anchors={anchors}
                  progressRef={progressRef}
                  snapNonceRef={snapNonceRef}
                  hintElRef={hintElRef}
                  fpsElRef={fpsElRef}
                  debugMode={debugMode}
                  showDebug={showDebug}
                  mobileMode={mobileMode}
                  reducedMotion={reducedMotion}
                  inView={inView}
                  onRoomChange={setRoomLabel}
                />
              </Canvas>
            ) : (
              /* Layout-preserving loading screen with progress bar */
              <div className="h-full w-full flex flex-col items-center justify-center bg-[#23211F] text-[#F4F1EB] gap-4 px-6">
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8C3BA]">
                  Preparing Architectural Table · {loadPct}%
                </div>
                <div className="w-56 h-[2px] bg-[#F4F1EB]/18 overflow-hidden">
                  <div
                    className="h-full bg-[#F4F1EB] transition-all duration-150"
                    style={{ width: `${loadPct}%` }}
                  />
                </div>
              </div>
            )}
          </WebGLErrorBoundary>
        )}

        {/* Minimal HUD */}
        <div className="pointer-events-none absolute top-4 left-4 right-4 sm:top-5 sm:left-6 sm:right-6 flex items-start justify-between gap-3 z-20">
          <div className="min-w-0 bg-[#1B1E21]/85 backdrop-blur-sm border border-[#F4F1EB]/18 px-3 py-2 text-[#F4F1EB]">
            <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#C8C3BA] truncate">
              Formstead · {mobileMode ? "Lite" : "Greybox"}
            </div>
            <div className="font-display text-xs sm:text-sm uppercase font-semibold tracking-[0.02em] mt-0.5 truncate">
              {roomLabel}
            </div>
            {showDebug && (
              <div
                ref={fpsElRef}
                className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#D9A86C] mt-1 tabular-nums"
              >
                -- FPS
              </div>
            )}
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setReducedMotion((v) => !v)}
              aria-pressed={reducedMotion}
              className="px-3 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.1em] border border-[#F4F1EB]/25 bg-[#1B1E21]/80 text-[#F4F1EB] hover:border-[#F4F1EB] transition-colors cursor-pointer"
            >
              {reducedMotion ? "Motion: Reduced" : "Motion: Full"}
            </button>
            {showDebug &&
              (["walk", "top-gf", "top-uf"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDebugMode(m)}
                  className={`px-3 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.1em] border cursor-pointer transition-colors ${
                    debugMode === m
                      ? "bg-[#F4F1EB] text-[#1B1E21] border-[#F4F1EB]"
                      : "bg-[#1B1E21]/80 text-[#F4F1EB] border-[#F4F1EB]/25 hover:border-[#F4F1EB]"
                  }`}
                >
                  {m === "walk" ? "Walk" : m === "top-gf" ? "Top GF" : "Top UF"}
                </button>
              ))}
            <button
              type="button"
              onClick={skipTour}
              className="px-3.5 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.1em] bg-[#F4F1EB] text-[#1B1E21] hover:bg-[#D7D2C9] transition-colors cursor-pointer"
            >
              Skip tour
            </button>
          </div>
        </div>

        <div
          ref={hintElRef}
          style={{ opacity: 1 }}
          className="pointer-events-none absolute bottom-7 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-[#1B1E21]/72 backdrop-blur-sm border border-[#F4F1EB]/20 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F4F1EB] transition-opacity duration-200 whitespace-nowrap"
        >
          Scroll to draw your home
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F4F1EB]/15 z-20" aria-hidden="true">
          <div
            ref={progressBarRef}
            style={{ transformOrigin: "left center", transform: "scaleX(0.01)" }}
            className="h-full w-full bg-[#F4F1EB] will-change-transform"
          />
        </div>
      </div>
    </section>
  );
}
