"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Line, OrthographicCamera, PerspectiveCamera, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { WebGLErrorBoundary } from "@/components/studio/WebGLErrorBoundary";
import type { CameraPathData } from "./types";

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function piecewiseParam(stops: CameraPathData["stops"], p: number): number {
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

function interpFov(stops: CameraPathData["stops"], p: number): number {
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

function VillaGreyboxScene({
  pathData,
  progressRef,
  debugMode,
  onRoomChange,
}: {
  pathData: CameraPathData;
  progressRef: React.MutableRefObject<number>;
  debugMode: "walk" | "top-gf" | "top-uf";
  onRoomChange: (room: string) => void;
}) {
  const { scene } = useGLTF("/assets/villa/villa_shell.glb");
  const smoothed = useRef(0);
  const lastRoom = useRef("");

  const doorRefs = useRef<{
    mainL: THREE.Object3D | null;
    mainR: THREE.Object3D | null;
    terL: THREE.Object3D | null;
    terR: THREE.Object3D | null;
    terBaseL: number;
    terBaseR: number;
  }>({ mainL: null, mainR: null, terL: null, terR: null, terBaseL: 0, terBaseR: 0 });

  useEffect(() => {
    const mainL = scene.getObjectByName("MainDoor_Left") || null;
    const mainR = scene.getObjectByName("MainDoor_Right") || null;
    const terL = scene.getObjectByName("TerraceDoor_Left") || null;
    const terR = scene.getObjectByName("TerraceDoor_Right") || null;
    doorRefs.current = {
      mainL,
      mainR,
      terL,
      terR,
      terBaseL: terL ? terL.position.x : 0,
      terBaseR: terR ? terR.position.x : 0,
    };
  }, [scene]);

  // Separate Catmull-Rom curves for position & look-at (single source from camera_path.json)
  const { posCurve, lookCurve, debugPtsGF, debugPtsUF } = useMemo(() => {
    const pc = new THREE.CatmullRomCurve3(
      pathData.stops.map((s) => new THREE.Vector3(...s.pos)),
      false,
      "catmullrom",
      0.18
    );
    const lc = new THREE.CatmullRomCurve3(
      pathData.stops.map((s) => new THREE.Vector3(...s.look)),
      false,
      "catmullrom",
      0.22
    );
    const samples = pc.getPoints(240);
    const gf = samples
      .filter((pt) => pt.y < 3.6)
      .map((pt) => [pt.x, 3.3, pt.z] as [number, number, number]);
    const uf = samples
      .filter((pt) => pt.y >= 3.2)
      .map((pt) => [pt.x, 6.95, pt.z] as [number, number, number]);
    return { posCurve: pc, lookCurve: lc, debugPtsGF: gf, debugPtsUF: uf };
  }, [pathData]);

  // Hide roof/upper slab during top-down debug slices so rooms & path are clearly readable!
  useEffect(() => {
    scene.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const n = obj.name;
      const isRoof = n.startsWith("Roof_");
      const isUF = n.startsWith("UF_") || n.startsWith("Terrace");
      if (debugMode === "top-gf") {
        obj.visible = !isRoof && !isUF;
      } else if (debugMode === "top-uf") {
        obj.visible = !isRoof;
      } else {
        obj.visible = true;
      }
    });
  }, [scene, debugMode]);

  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpLook = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, rawDelta) => {
    const { camera } = state;
    const dt = Math.min(rawDelta, 0.05);
    smoothed.current += (progressRef.current - smoothed.current) * Math.min(1, dt * 8.0);
    const p = smoothed.current;

    // Door animations synced to scroll ranges
    const [m0, m1] = pathData.doors.mainDoorRange;
    const mainOpen =
      smoothstep(m0, m0 + 0.04, p) * (1 - smoothstep(m1 - 0.03, m1, p));
    if (doorRefs.current.mainL) doorRefs.current.mainL.rotation.y = mainOpen * (Math.PI * 0.48);
    if (doorRefs.current.mainR) doorRefs.current.mainR.rotation.y = -mainOpen * (Math.PI * 0.48);

    const [t0, t1] = pathData.doors.terraceDoorRange;
    const terOpen = smoothstep(t0, t0 + 0.02, p) * (1 - smoothstep(t1, Math.min(1, t1 + 0.02), p));
    if (doorRefs.current.terL) {
      doorRefs.current.terL.position.x = doorRefs.current.terBaseL - terOpen * 1.45;
    }
    if (doorRefs.current.terR) {
      doorRefs.current.terR.position.x = doorRefs.current.terBaseR + terOpen * 1.45;
    }

    // Active room label
    let nearest = pathData.stops[0];
    for (const s of pathData.stops) {
      if (Math.abs(p - s.t) < Math.abs(p - nearest.t)) nearest = s;
    }
    if (nearest.room !== lastRoom.current) {
      lastRoom.current = nearest.room;
      onRoomChange(nearest.room);
    }

    if (debugMode !== "walk") return;

    // Piecewise stop.t -> spline u mapping (ZERO arc-length drift: camera, label, and doors stay 100% locked!)
    const u = piecewiseParam(pathData.stops, p);
    posCurve.getPoint(u, tmpPos);
    lookCurve.getPoint(u, tmpLook);
    camera.position.copy(tmpPos);
    camera.up.set(0, 1, 0);
    camera.lookAt(tmpLook);

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = interpFov(pathData.stops, p);
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
    }
  });

  return (
    <>
      <color attach="background" args={[debugMode === "walk" ? "#D8D6D0" : "#EFECE6"]} />
      <hemisphereLight args={["#FFFFFF", "#7A7872", 1.05]} />
      <directionalLight
        position={[18, 28, 20]}
        intensity={1.25}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-14, 12, -14]} intensity={0.45} />

      <primitive object={scene} />

      {/* Explicit active camera per mode so switching Top -> Walk always restores a true PerspectiveCamera */}
      {debugMode === "walk" && (
        <PerspectiveCamera
          makeDefault
          fov={52}
          near={0.05}
          far={160}
          position={pathData.stops[0].pos}
        />
      )}
      {debugMode === "top-gf" && (
        <>
          <OrthographicCamera
            makeDefault
            position={[0.5, 24, 1.0]}
            rotation={[-Math.PI / 2, 0, 0]}
            zoom={34}
            near={0.1}
            far={80}
          />
          {debugPtsGF.length > 1 && (
            <Line points={debugPtsGF} color="#D9480F" lineWidth={3.2} />
          )}
        </>
      )}
      {debugMode === "top-uf" && (
        <>
          <OrthographicCamera
            makeDefault
            position={[0.5, 26, 1.0]}
            rotation={[-Math.PI / 2, 0, 0]}
            zoom={34}
            near={0.1}
            far={80}
          />
          {debugPtsUF.length > 1 && (
            <Line points={debugPtsUF} color="#1B4332" lineWidth={3.2} />
          )}
        </>
      )}
    </>
  );
}

export function VillaWalkthrough({
  initialDebug = "walk",
}: {
  initialDebug?: "walk" | "top-gf" | "top-uf";
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const [pathData, setPathData] = useState<CameraPathData | null>(null);
  const [roomLabel, setRoomLabel] = useState("Main Entrance");
  const [debugMode, setDebugMode] = useState<"walk" | "top-gf" | "top-uf">(initialDebug);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const c = new AbortController();
    fetch("/assets/villa/camera_path.json", { signal: c.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load camera_path.json (${r.status})`);
        return r.json() as Promise<CameraPathData>;
      })
      .then(setPathData)
      .catch((e) => {
        if (e?.name !== "AbortError") setError(String(e?.message || e));
      });
    return () => c.abort();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const max = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, (window.scrollY - el.offsetTop) / max));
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

  const skipTour = () => {
    const el = sectionRef.current;
    if (!el) return;
    window.scrollTo({ top: el.offsetTop + el.offsetHeight - window.innerHeight, behavior: "smooth" });
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#1B1E21] text-[#F4F1EB] p-8 font-mono text-xs">
        {error}
      </div>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="relative bg-[#1B1E21] h-[1100vh]"
      aria-label="Formstead Phase 1 villa greybox walkthrough"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <WebGLErrorBoundary>
          {pathData ? (
            <Canvas
              shadows
              dpr={[1, 1.75]}
              camera={{ fov: 52, near: 0.05, far: 160, position: pathData.stops[0].pos }}
              gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
            >
              <Suspense fallback={null}>
                <VillaGreyboxScene
                  pathData={pathData}
                  progressRef={progressRef}
                  debugMode={debugMode}
                  onRoomChange={setRoomLabel}
                />
              </Suspense>
            </Canvas>
          ) : (
            <div className="h-full w-full flex items-center justify-center bg-[#1B1E21] text-[#9BA0A6] font-mono text-[11px] uppercase tracking-[0.14em]">
              Loading Villa Shell &amp; Camera Path...
            </div>
          )}
        </WebGLErrorBoundary>

        {/* Minimal Monograph HUD */}
        <div className="pointer-events-none absolute top-5 left-6 right-6 flex items-start justify-between gap-4 z-20">
          <div className="bg-[#1B1E21]/82 backdrop-blur-sm border border-[#F4F1EB]/18 px-3.5 py-2 text-[#F4F1EB]">
            <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#D9A86C]">
              Phase 1 · Greybox Walkthrough
            </div>
            <div className="font-display text-sm uppercase font-semibold tracking-[0.02em] mt-0.5">
              {debugMode === "walk" ? roomLabel : debugMode === "top-gf" ? "Debug Top — Ground Floor" : "Debug Top — Upper Floor"}
            </div>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            {(["walk", "top-gf", "top-uf"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setDebugMode(m)}
                className={`px-3 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.1em] border cursor-pointer transition-colors ${
                  debugMode === m
                    ? "bg-[#D9A86C] text-[#1B1E21] border-[#D9A86C]"
                    : "bg-[#1B1E21]/78 text-[#F4F1EB] border-[#F4F1EB]/25 hover:border-[#D9A86C]"
                }`}
              >
                {m === "walk" ? "Walk" : m === "top-gf" ? "Top GF" : "Top UF"}
              </button>
            ))}
            <button
              type="button"
              onClick={skipTour}
              className="px-3.5 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.1em] bg-[#F4F1EB] text-[#1B1E21] hover:bg-[#D9A86C] transition-colors cursor-pointer"
            >
              Skip Tour ↓
            </button>
          </div>
        </div>

        {/* Scroll progress hairline */}
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F4F1EB]/15 z-20" aria-hidden="true">
          <div
            ref={progressBarRef}
            style={{ transformOrigin: "left center", transform: "scaleX(0.01)" }}
            className="h-full w-full bg-[#D9A86C] will-change-transform"
          />
        </div>
      </div>
    </section>
  );
}
