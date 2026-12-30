"use client";

import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Line, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { WebGLErrorBoundary } from "@/components/studio/WebGLErrorBoundary";

interface SceneProps {
  progressRef: React.MutableRefObject<number>;
}

function useTex(path: string, rx = 2, ry = 2) {
  const tex = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const t = loader.load(path);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [path, rx, ry]);

  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function SoftProp({
  url,
  position,
  scale = 1,
  rotation = [0, 0, 0],
}: {
  url: string;
  position: [number, number, number];
  scale?: number;
  rotation?: [number, number, number];
}) {
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => {
    const c = scene.clone(true);
    const box = new THREE.Box3().setFromObject(c);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const s = scale / maxDim;
    c.scale.setScalar(s);
    c.position.set(-center.x * s, -box.min.y * s, -center.z * s);
    return c;
  }, [scene, scale]);

  return (
    <group position={position} rotation={rotation}>
      <primitive object={cloned} />
    </group>
  );
}

// Reusable Mullioned Residential Window / Sliding Balcony Door
function ResidentialWindow({
  position,
  rotation = [0, 0, 0],
  width = 2.4,
  height = 1.9,
  panes = 2,
  seeThrough = false,
  glowRef,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  width?: number;
  height?: number;
  panes?: number;
  seeThrough?: boolean;
  glowRef?: React.RefObject<THREE.MeshStandardMaterial | null>;
}) {
  const frameT = 0.09;
  const depth = 0.22;
  return (
    <group position={position} rotation={rotation}>
      {/* Stone Sill */}
      <mesh position={[0, -height / 2 - 0.04, 0.08]}>
        <boxGeometry args={[width + 0.16, 0.08, depth + 0.12]} />
        <meshStandardMaterial color="#CFC6B9" roughness={0.75} />
      </mesh>
      {/* Top / Bottom / Left / Right Dark Bronze Frame */}
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[width + frameT, frameT, depth]} />
        <meshStandardMaterial color="#25211E" metalness={0.55} roughness={0.4} />
      </mesh>
      <mesh position={[0, -height / 2, 0]}>
        <boxGeometry args={[width + frameT, frameT, depth]} />
        <meshStandardMaterial color="#25211E" metalness={0.55} roughness={0.4} />
      </mesh>
      <mesh position={[-width / 2, 0, 0]}>
        <boxGeometry args={[frameT, height, depth]} />
        <meshStandardMaterial color="#25211E" metalness={0.55} roughness={0.4} />
      </mesh>
      <mesh position={[width / 2, 0, 0]}>
        <boxGeometry args={[frameT, height, depth]} />
        <meshStandardMaterial color="#25211E" metalness={0.55} roughness={0.4} />
      </mesh>
      {/* Vertical Mullions */}
      {Array.from({ length: panes - 1 }).map((_, idx) => {
        const mx = -width / 2 + ((idx + 1) * width) / panes;
        return (
          <mesh key={idx} position={[mx, 0, 0]}>
            <boxGeometry args={[0.055, height, depth * 0.85]} />
            <meshStandardMaterial color="#25211E" metalness={0.55} roughness={0.4} />
          </mesh>
        );
      })}
      {/* Recessed Curtain/Amber Residential Glazing (see-through for main living room French doors!) */}
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[width - frameT * 0.6, height - frameT * 0.6]} />
        {seeThrough ? (
          <meshPhysicalMaterial
            color="#C9D8E4"
            transparent
            opacity={0.14}
            roughness={0.08}
            metalness={0.12}
            depthWrite={false}
          />
        ) : (
          <meshStandardMaterial
            ref={glowRef}
            color="#C9D8E4"
            emissive="#E9A355"
            emissiveIntensity={0.42}
            roughness={0.18}
            metalness={0.12}
          />
        )}
      </mesh>
    </group>
  );
}

// Sculpted Courtyard Tree (warm timber trunk + soft layered olive-sage canopy)
function CourtyardTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.35, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.16, 2.7, 7]} />
        <meshStandardMaterial color="#594638" roughness={0.92} />
      </mesh>
      <mesh position={[0, 3.05, 0]} castShadow>
        <dodecahedronGeometry args={[1.15, 0]} />
        <meshStandardMaterial color="#4C6047" roughness={0.9} />
      </mesh>
      <mesh position={[0.62, 2.65, 0.35]} castShadow>
        <dodecahedronGeometry args={[0.78, 0]} />
        <meshStandardMaterial color="#5B7053" roughness={0.9} />
      </mesh>
      <mesh position={[-0.58, 2.75, -0.25]} castShadow>
        <dodecahedronGeometry args={[0.72, 0]} />
        <meshStandardMaterial color="#42553E" roughness={0.9} />
      </mesh>
    </group>
  );
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lerpColor(a: THREE.Color, b: THREE.Color, c: THREE.Color, t: number, out: THREE.Color) {
  if (t < 0.5) out.copy(a).lerp(b, t * 2);
  else out.copy(b).lerp(c, (t - 0.5) * 2);
}

function VillaJourney({ progressRef }: SceneProps) {
  const { camera, scene } = useThree();
  const smoothed = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });

  const compoundRef = useRef<THREE.Group>(null);
  const plinthRef = useRef<THREE.Group>(null);
  const groundRef = useRef<THREE.Group>(null);
  const firstSlabRef = useRef<THREE.Group>(null);
  const upperRef = useRef<THREE.Group>(null);
  const roofRef = useRef<THREE.Group>(null);
  const solarRef = useRef<THREE.Group>(null);
  const pegGroupRef = useRef<THREE.Group>(null);
  const interiorLightRef = useRef<THREE.PointLight>(null);
  const porchLightRef = useRef<THREE.PointLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);

  const travertine = useTex("/assets/textures/travertine.webp", 2.5, 2);
  const plaster = useTex("/assets/textures/white_plaster.webp", 2, 1);
  const teak = useTex("/assets/textures/teak_wood.webp", 2, 1);
  const grass = useTex("/assets/textures/grass.webp", 5, 5);
  const granite = useTex("/assets/textures/granite_paving.webp", 2, 2);

  // One unbroken residential arrival path:
  // Surveyed Plot → Rising G+1 Villa → Living Room Terrace Approach → Inside Living Room → Clean Exit → Twilight Blue-Hour Villa Hero
  const { camCurve, lookCurve } = useMemo(() => {
    const cam = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.0, 2.8, 22.8),   // 0.00 Establishing wide across surveyed plot
        new THREE.Vector3(10.8, 4.4, 16.5),  // 0.25 Sweeping 3/4 orbit as compound & villa rise
        new THREE.Vector3(3.4, 2.1, 10.8),   // 0.46 Approaching front veranda & living room doors
        new THREE.Vector3(1.6, 1.85, 4.6),   // 0.60 Gliding straight into the furnished living room
        new THREE.Vector3(0.8, 1.75, 2.0),   // 0.72 Inside serene living room looking at teak wall & stairs
        new THREE.Vector3(2.8, 2.0, 9.6),    // 0.85 Clean exit out front veranda
        new THREE.Vector3(11.6, 4.6, 16.2),  // 1.00 Full G+1 residential villa hero in twilight blue hour
      ],
      false,
      "catmullrom",
      0.5
    );
    const look = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 1.4, 0),
        new THREE.Vector3(0, 2.6, 0),
        new THREE.Vector3(1.4, 1.9, 1.5),
        new THREE.Vector3(1.4, 1.65, -1.6),
        new THREE.Vector3(1.2, 1.6, -3.5),
        new THREE.Vector3(0.5, 2.4, -0.5),
        new THREE.Vector3(0, 2.6, 0),
      ],
      false,
      "catmullrom",
      0.5
    );
    return { camCurve: cam, lookCurve: look };
  }, []);

  const tmpCam = useMemo(() => new THREE.Vector3(), []);
  const tmpLook = useMemo(() => new THREE.Vector3(), []);
  const skyGolden = useMemo(() => new THREE.Color("#E5C7A5"), []);
  const skyDusk = useMemo(() => new THREE.Color("#8B95A8"), []);
  const skyBlueHour = useMemo(() => new THREE.Color("#364D69"), []);
  const skyOut = useMemo(() => new THREE.Color(), []);
  const sunGolden = useMemo(() => new THREE.Color("#FFD59E"), []);
  const sunDusk = useMemo(() => new THREE.Color("#A8C0E0"), []);
  const sunOut = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  const plotPts: [number, number, number][] = useMemo(
    () => [
      [-10.2, 0.04, 10.2],
      [10.2, 0.04, 10.2],
      [10.2, 0.04, -9.2],
      [-10.2, 0.04, -9.2],
      [-10.2, 0.04, 10.2],
    ],
    []
  );
  const setbackPts: [number, number, number][] = useMemo(
    () => [
      [-8.0, 0.06, 6.2],
      [8.0, 0.06, 6.2],
      [8.0, 0.06, -6.0],
      [-8.0, 0.06, -6.0],
      [-8.0, 0.06, 6.2],
    ],
    []
  );

  const hillPositions = useMemo(
    () => [
      { pos: [-26, 1.8, -44] as [number, number, number], s: [34, 4.0, 14] as [number, number, number], col: "#9E9489" },
      { pos: [6, 2.4, -54] as [number, number, number], s: [44, 5.2, 16] as [number, number, number], col: "#8C847E" },
      { pos: [34, 1.5, -42] as [number, number, number], s: [30, 3.6, 12] as [number, number, number], col: "#A3998D" },
    ],
    []
  );

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    smoothed.current += (progressRef.current - smoothed.current) * Math.min(1, dt * 6.5);
    const p = smoothed.current;

    camCurve.getPointAt(Math.max(0, Math.min(1, p)), tmpCam);
    lookCurve.getPointAt(Math.max(0, Math.min(1, p)), tmpLook);
    camera.position.set(
      tmpCam.x + pointer.current.x * 0.4,
      tmpCam.y - pointer.current.y * 0.18,
      tmpCam.z
    );
    camera.lookAt(tmpLook);

    lerpColor(skyGolden, skyDusk, skyBlueHour, p, skyOut);
    if (scene.background instanceof THREE.Color) scene.background.copy(skyOut);
    else scene.background = skyOut.clone();
    if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(skyOut);

    if (sunRef.current) {
      sunOut.copy(sunGolden).lerp(sunDusk, smoothstep(0.35, 0.95, p));
      sunRef.current.color.copy(sunOut);
      sunRef.current.intensity = THREE.MathUtils.lerp(2.2, 0.65, smoothstep(0.25, 0.95, p));
      sunRef.current.position.set(
        THREE.MathUtils.lerp(18, -12, p),
        THREE.MathUtils.lerp(10, 14, p),
        THREE.MathUtils.lerp(15, 11, p)
      );
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(1.1, 0.55, smoothstep(0.3, 0.95, p));
    }

    // Staged residential construction sequence rising smoothly from the surveyed plot
    const tCompound = smoothstep(0.05, 0.18, p);
    const tPlinth = smoothstep(0.08, 0.20, p);
    const tGround = smoothstep(0.14, 0.30, p);
    const tSlab1 = smoothstep(0.22, 0.36, p);
    const tUpper = smoothstep(0.28, 0.44, p);
    const tRoof = smoothstep(0.34, 0.48, p);
    const tSolar = smoothstep(0.42, 0.56, p);

    if (compoundRef.current) {
      compoundRef.current.scale.y = Math.max(0.001, tCompound);
      compoundRef.current.visible = tCompound > 0.01;
    }
    if (plinthRef.current) {
      plinthRef.current.scale.y = Math.max(0.001, tPlinth);
      plinthRef.current.visible = tPlinth > 0.01;
    }
    if (groundRef.current) {
      groundRef.current.scale.y = Math.max(0.001, tGround);
      groundRef.current.visible = tGround > 0.01;
    }
    if (firstSlabRef.current) {
      firstSlabRef.current.position.y = THREE.MathUtils.lerp(1.8, 3.12, tSlab1);
      firstSlabRef.current.scale.set(Math.max(0.001, tSlab1), 1, Math.max(0.001, tSlab1));
      firstSlabRef.current.visible = tSlab1 > 0.01;
    }
    if (upperRef.current) {
      upperRef.current.scale.y = Math.max(0.001, tUpper);
      upperRef.current.visible = tUpper > 0.01;
    }
    if (roofRef.current) {
      roofRef.current.position.y = THREE.MathUtils.lerp(7.9, 6.22, tRoof);
      roofRef.current.scale.setScalar(Math.max(0.001, tRoof));
      roofRef.current.visible = tRoof > 0.01;
    }
    if (solarRef.current) {
      solarRef.current.scale.setScalar(Math.max(0.001, tSolar));
      solarRef.current.visible = tSolar > 0.01;
    }
    if (pegGroupRef.current) pegGroupRef.current.visible = p < 0.30;

    const glow = smoothstep(0.28, 0.72, p);
    if (interiorLightRef.current) interiorLightRef.current.intensity = glow * 8.5;
    if (porchLightRef.current) porchLightRef.current.intensity = glow * 3.5;
  });

  return (
    <>
      <color attach="background" args={["#E5C7A5"]} />
      <fog attach="fog" args={["#E5C7A5", 20, 72]} />

      <Environment resolution={128} frames={1} environmentIntensity={0.72}>
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[0, 14, 12]}
          rotation={[Math.PI / 2.5, 0, 0]}
          scale={[26, 12, 1]}
          color="#FFE5C2"
        />
        <Lightformer form="ring" intensity={0.95} position={[-12, 6, -12]} scale={14} color="#7DA0C4" />
      </Environment>

      <hemisphereLight ref={hemiRef} args={["#FFEBD2", "#837665", 1.1]} />
      <directionalLight
        ref={sunRef}
        position={[18, 10, 15]}
        intensity={2.2}
        color="#FFD59E"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.0005}
      />

      {/* Surrounding Deccan Terrain */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} receiveShadow>
        <planeGeometry args={[190, 190]} />
        <meshStandardMaterial color="#C8B9A3" roughness={0.96} />
      </mesh>

      {/* Landscaped Residential Lawn Pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0.5]} receiveShadow>
        <planeGeometry args={[20.4, 19.4]} />
        <meshStandardMaterial map={grass} color="#8BA07B" roughness={0.95} />
      </mesh>

      {/* Granite Paved Driveway Leading to Carport */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4.5, 0.02, 5.2]} receiveShadow>
        <planeGeometry args={[4.4, 9.6]} />
        <meshStandardMaterial map={granite} color="#B8B1A6" roughness={0.84} />
      </mesh>

      {/* Distant Plateau Ridges */}
      {hillPositions.map((h, i) => (
        <mesh key={i} position={h.pos} scale={h.s} rotation={[0, Math.PI / 4, 0]}>
          <cylinderGeometry args={[0.72, 1.0, 1, 5]} />
          <meshStandardMaterial color={h.col} roughness={1} />
        </mesh>
      ))}

      {/* Plot Boundary & Setback Dashed Lines */}
      <Line points={plotPts} color="#F4F1EB" lineWidth={1.1} dashed dashSize={0.5} gapSize={0.3} />
      <Line points={setbackPts} color="#D9A86C" lineWidth={1.3} />

      {/* Corner Survey Pegs */}
      <group ref={pegGroupRef}>
        {[
          [-10.2, 10.2],
          [10.2, 10.2],
          [10.2, -9.2],
          [-10.2, -9.2],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.25, z]} castShadow>
            <boxGeometry args={[0.18, 0.5, 0.18]} />
            <meshStandardMaterial color="#EFEAE2" roughness={0.85} />
          </mesh>
        ))}
      </group>

      {/* Perimeter Residential Compound Wall + Slatted Gate Piers */}
      <group ref={compoundRef}>
        {/* Rear & Side Compound Walls */}
        <mesh position={[0, 0.65, -9.1]} castShadow receiveShadow>
          <boxGeometry args={[20.4, 1.3, 0.26]} />
          <meshStandardMaterial map={plaster} color="#E6DFD4" roughness={0.85} />
        </mesh>
        <mesh position={[-10.1, 0.65, 0.5]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 1.3, 19.4]} />
          <meshStandardMaterial map={plaster} color="#E6DFD4" roughness={0.85} />
        </mesh>
        <mesh position={[10.1, 0.65, 0.5]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 1.3, 19.4]} />
          <meshStandardMaterial map={plaster} color="#E6DFD4" roughness={0.85} />
        </mesh>
        {/* Front Low Boundary Walls flanking Driveway Gate */}
        <mesh position={[3.8, 0.58, 10.1]} castShadow receiveShadow>
          <boxGeometry args={[12.6, 1.16, 0.26]} />
          <meshStandardMaterial map={plaster} color="#E6DFD4" roughness={0.85} />
        </mesh>
        <mesh position={[-8.4, 0.58, 10.1]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 1.16, 0.26]} />
          <meshStandardMaterial map={plaster} color="#E6DFD4" roughness={0.85} />
        </mesh>
        {/* Gate Pillars */}
        <mesh position={[-6.7, 0.78, 10.1]} castShadow>
          <boxGeometry args={[0.48, 1.56, 0.48]} />
          <meshStandardMaterial map={travertine} color="#DDD3C5" roughness={0.68} />
        </mesh>
        <mesh position={[-2.4, 0.78, 10.1]} castShadow>
          <boxGeometry args={[0.48, 1.56, 0.48]} />
          <meshStandardMaterial map={travertine} color="#DDD3C5" roughness={0.68} />
        </mesh>
      </group>

      {/* Residential Courtyard Trees & Shrubs */}
      <Suspense fallback={null}>
        <CourtyardTree position={[7.8, 0, 5.2]} scale={0.95} />
        <CourtyardTree position={[-8.2, 0, -4.6]} scale={1.08} />
        <CourtyardTree position={[8.1, 0, -6.2]} scale={1.12} />
        <SoftProp url="/assets/models/shrub.glb" position={[6.2, 0, 7.6]} scale={1.6} />
        <SoftProp url="/assets/models/shrub.glb" position={[-8.0, 0, 7.2]} scale={1.5} />
        <SoftProp url="/assets/models/shrub.glb" position={[8.2, 0, 0.6]} scale={1.4} />
      </Suspense>

      {/* ─── 01. STONE PLINTH & ENTRY STEPS ─── */}
      <group ref={plinthRef}>
        <mesh position={[0.4, 0.18, -0.3]} receiveShadow castShadow>
          <boxGeometry args={[12.8, 0.36, 8.6]} />
          <meshStandardMaterial map={travertine} color="#DFD5C6" roughness={0.64} />
        </mesh>
        {/* Front Entry Steps */}
        <mesh position={[-0.9, 0.09, 4.35]} receiveShadow>
          <boxGeometry args={[2.8, 0.18, 0.8]} />
          <meshStandardMaterial map={travertine} color="#D8CEBF" roughness={0.7} />
        </mesh>
      </group>

      {/* ─── 02. GROUND FLOOR: CARPORT + FOYER + LIVING + DINING/KITCHEN ─── */}
      <group ref={groundRef} position={[0, 0.36, 0]}>
        {/* Interior Travertine Floor */}
        <mesh position={[1.4, 0.02, -0.3]} receiveShadow>
          <boxGeometry args={[10.0, 0.04, 7.8]} />
          <meshStandardMaterial map={travertine} color="#EDE5D9" roughness={0.42} />
        </mesh>

        {/* Left Shaded Carport Columns & Real SUV */}
        <mesh position={[-5.75, 1.38, 3.65]} castShadow>
          <boxGeometry args={[0.32, 2.76, 0.32]} />
          <meshStandardMaterial map={plaster} color="#EAE3D8" roughness={0.82} />
        </mesh>
        <mesh position={[-5.75, 1.38, -3.95]} castShadow>
          <boxGeometry args={[0.32, 2.76, 0.32]} />
          <meshStandardMaterial map={plaster} color="#EAE3D8" roughness={0.82} />
        </mesh>
        <Suspense fallback={null}>
          <SoftProp
            url="/assets/models/suv-luxury.glb"
            position={[-4.5, 0.02, 0.1]}
            rotation={[0, 0, 0]}
            scale={3.7}
          />
        </Suspense>

        {/* Solid Enclosed Ground-Floor Residence Shell (Back, Right, Left Carport Wall) */}
        <mesh position={[1.6, 1.38, -4.05]} castShadow receiveShadow>
          <boxGeometry args={[10.4, 2.76, 0.3]} />
          <meshStandardMaterial map={teak} color="#966439" roughness={0.56} />
        </mesh>
        <mesh position={[6.55, 1.38, -0.3]} castShadow receiveShadow>
          <boxGeometry args={[0.32, 2.76, 7.8]} />
          <meshStandardMaterial map={plaster} color="#ECE6DC" roughness={0.82} />
        </mesh>
        <mesh position={[-2.9, 1.38, -0.3]} castShadow receiveShadow>
          <boxGeometry args={[0.3, 2.76, 7.8]} />
          <meshStandardMaterial map={plaster} color="#ECE6DC" roughness={0.82} />
        </mesh>

        {/* Front Facade Piers framing Proper Residential Entrance & Living French Doors */}
        {/* Pier between Carport and Main Entrance */}
        <mesh position={[-2.25, 1.38, 3.5]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 2.76, 0.32]} />
          <meshStandardMaterial map={travertine} color="#DCD2C2" roughness={0.68} />
        </mesh>
        {/* Double-Leaf Burma Teak Main Door */}
        <mesh position={[-0.9, 1.18, 3.5]} castShadow>
          <boxGeometry args={[1.5, 2.36, 0.14]} />
          <meshStandardMaterial map={teak} color="#6D4322" roughness={0.54} />
        </mesh>
        {/* Brass Door Pulls */}
        <mesh position={[-0.98, 1.1, 3.6]}>
          <boxGeometry args={[0.04, 0.65, 0.04]} />
          <meshStandardMaterial color="#C89E52" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[-0.82, 1.1, 3.6]}>
          <boxGeometry args={[0.04, 0.65, 0.04]} />
          <meshStandardMaterial color="#C89E52" metalness={0.8} roughness={0.25} />
        </mesh>
        {/* Header above Main Door */}
        <mesh position={[-0.9, 2.56, 3.5]}>
          <boxGeometry args={[1.55, 0.4, 0.32]} />
          <meshStandardMaterial map={plaster} color="#ECE6DC" roughness={0.82} />
        </mesh>
        {/* Right-side Front Masonry Pier (Dining Wing Corner) */}
        <mesh position={[5.65, 1.38, 3.5]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 2.76, 0.32]} />
          <meshStandardMaterial map={plaster} color="#ECE6DC" roughness={0.82} />
        </mesh>
        {/* Lintel over Living Room Sliding Doors */}
        <mesh position={[2.25, 2.58, 3.5]}>
          <boxGeometry args={[4.95, 0.36, 0.32]} />
          <meshStandardMaterial map={plaster} color="#ECE6DC" roughness={0.82} />
        </mesh>

        {/* Living Room Multi-Pane See-Through Sliding French Doors */}
        <ResidentialWindow position={[2.25, 1.2, 3.52]} width={4.6} height={2.34} panes={3} seeThrough />

        {/* Side Dining Room Tall Windows */}
        <ResidentialWindow
          position={[6.72, 1.45, -1.2]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.6}
          height={1.6}
          panes={2}
        />

        {/* Interior Home Furniture (warm, residential, unmistakably a villa!) */}
        {/* L-shaped Cream Sectional Sofa */}
        <mesh position={[1.4, 0.32, -1.4]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 0.56, 0.95]} />
          <meshStandardMaterial color="#E6DFD5" roughness={0.92} />
        </mesh>
        <mesh position={[0.35, 0.32, -0.4]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.56, 1.9]} />
          <meshStandardMaterial color="#E6DFD5" roughness={0.92} />
        </mesh>
        {/* Woven Living Area Rug */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.5, 0.045, -0.4]}>
          <planeGeometry args={[3.4, 2.6]} />
          <meshStandardMaterial color="#C8BEB0" roughness={0.98} />
        </mesh>
        {/* Interior Wooden Staircase Core ascending to Floor 1 */}
        {Array.from({ length: 8 }).map((_, si) => (
          <mesh key={si} position={[5.2, 0.2 + si * 0.28, -2.2 + si * 0.36]} castShadow>
            <boxGeometry args={[1.25, 0.08, 0.34]} />
            <meshStandardMaterial map={teak} color="#7D502A" roughness={0.58} />
          </mesh>
        ))}

        {/* Real GLB Coffee Table & Ceiling-Mounted Pendant Lamp */}
        <Suspense fallback={null}>
          <SoftProp url="/assets/models/coffee-table.glb" position={[1.6, 0.05, -0.25]} scale={1.4} />
          <SoftProp url="/assets/models/lamp.glb" position={[1.6, 1.28, -0.25]} scale={1.42} />
        </Suspense>

        <pointLight ref={interiorLightRef} position={[1.6, 2.2, -0.4]} color="#FFB96B" intensity={0} distance={14} decay={2} />
        <pointLight ref={porchLightRef} position={[-0.9, 2.1, 4.1]} color="#FFD093" intensity={0} distance={7} decay={2} />
      </group>

      {/* ─── 03. FIRST FLOOR SLAB & CANTILEVERED BALCONY ─── */}
      <group ref={firstSlabRef} position={[0.4, 3.12, 0.4]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[13.2, 0.34, 9.6]} />
          <meshStandardMaterial map={plaster} color="#EFEAE2" roughness={0.78} />
        </mesh>
        {/* Warm Burma Teak Soffit Underside */}
        <mesh position={[0, -0.18, 0]}>
          <boxGeometry args={[12.8, 0.06, 9.2]} />
          <meshStandardMaterial map={teak} color="#A67040" roughness={0.58} />
        </mesh>
        {/* Frameless Glass Balcony Balustrade + Teak Top Rail */}
        <mesh position={[1.8, 0.65, 4.58]}>
          <boxGeometry args={[8.4, 0.96, 0.04]} />
          <meshPhysicalMaterial color="#A8C5DA" transparent opacity={0.36} roughness={0.08} metalness={0.12} />
        </mesh>
        <mesh position={[1.8, 1.15, 4.58]}>
          <boxGeometry args={[8.5, 0.06, 0.09]} />
          <meshStandardMaterial map={teak} color="#6E4523" roughness={0.55} />
        </mesh>
      </group>

      {/* ─── 04. FIRST FLOOR: PRIVATE BEDROOM SUITES + LOUVERS ─── */}
      <group ref={upperRef} position={[0.4, 3.29, -0.5]}>
        {/* Main Upper Volume (Bedrooms + Family Lounge) */}
        <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[11.8, 2.8, 7.2]} />
          <meshStandardMaterial map={plaster} color="#F2EDE5" roughness={0.82} />
        </mesh>
        {/* Accent Travertine Band on Master Bedroom Corner */}
        <mesh position={[-4.2, 1.4, 3.63]} castShadow>
          <boxGeometry args={[3.4, 2.8, 0.12]} />
          <meshStandardMaterial map={travertine} color="#DDD2C2" roughness={0.66} />
        </mesh>

        {/* Three Proper Mullioned Residential Bedroom Windows / Sliding Balcony Doors */}
        <ResidentialWindow position={[-3.8, 1.38, 3.68]} width={2.1} height={1.95} panes={2} />
        <ResidentialWindow position={[0.4, 1.2, 3.63]} width={3.2} height={2.25} panes={3} />
        <ResidentialWindow position={[4.1, 1.38, 3.63]} width={2.1} height={1.85} panes={2} />

        {/* Right Side Bedroom Window */}
        <ResidentialWindow
          position={[5.92, 1.42, -0.4]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.2}
          height={1.65}
          panes={2}
        />

        {/* Vertical Burma Teak Privacy Louver Screen flanking Master Suite */}
        <group position={[-2.15, 0, 3.74]}>
          {Array.from({ length: 8 }).map((_, idx) => (
            <mesh key={idx} position={[idx * 0.22, 1.4, 0]} castShadow>
              <boxGeometry args={[0.06, 2.8, 0.14]} />
              <meshStandardMaterial map={teak} color="#7A4B24" roughness={0.56} />
            </mesh>
          ))}
        </group>
      </group>

      {/* ─── 05. ROOF CANOPY, PARAPET & STAIRCASE MUMTY ─── */}
      <group ref={roofRef} position={[0.4, 6.22, -0.1]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[13.2, 0.28, 9.2]} />
          <meshStandardMaterial map={plaster} color="#EFEAE2" roughness={0.78} />
        </mesh>
        <mesh position={[0, -0.15, 0]}>
          <boxGeometry args={[12.8, 0.05, 8.8]} />
          <meshStandardMaterial map={teak} color="#A67040" roughness={0.58} />
        </mesh>
        {/* Parapet Coping */}
        <mesh position={[0, 0.28, 4.48]} castShadow>
          <boxGeometry args={[13.2, 0.3, 0.22]} />
          <meshStandardMaterial color="#3A3530" roughness={0.58} />
        </mesh>
        <mesh position={[0, 0.28, -4.48]} castShadow>
          <boxGeometry args={[13.2, 0.3, 0.22]} />
          <meshStandardMaterial color="#3A3530" roughness={0.58} />
        </mesh>
        {/* Staircase Headroom / Mumty Volume (Classic Indian G+1 Signature!) */}
        <mesh position={[3.8, 1.05, -2.1]} castShadow receiveShadow>
          <boxGeometry args={[2.9, 1.85, 3.0]} />
          <meshStandardMaterial map={plaster} color="#E9E3D8" roughness={0.82} />
        </mesh>
      </group>

      {/* ─── 06. ROOFTOP SOLAR ARRAY (Formstead Sustainability USP!) ─── */}
      <group ref={solarRef} position={[-2.2, 6.56, -1.2]}>
        {[0, 1.45, 2.9, 4.35].map((ox, i) => (
          <mesh key={i} position={[ox, 0.16, 0]} rotation={[-0.22, 0, 0]} castShadow>
            <boxGeometry args={[1.25, 0.05, 2.1]} />
            <meshStandardMaterial color="#1D3247" metalness={0.65} roughness={0.22} />
          </mesh>
        ))}
      </group>
    </>
  );
}

export function HeroScene3D({ progressRef }: SceneProps) {
  return (
    <WebGLErrorBoundary fallbackImage="/assets/hero/hero-03-loggia.webp">
      <div className="h-full w-full">
        <Canvas
          shadows
          dpr={[1, 1.75]}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
          }}
          camera={{ position: [0.0, 2.8, 22.8], fov: 44, near: 0.1, far: 130 }}
        >
          <VillaJourney progressRef={progressRef} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
