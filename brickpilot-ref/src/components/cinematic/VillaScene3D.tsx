import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Grid, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'

export interface VillaSceneProps {
  mode: 'intro' | 'hero'
  entering?: boolean
  reducedMotion?: boolean
  activeHotspot?: string | null
  viewVariant?: 'realistic' | 'massing'
  onStageChange?: (stage: number) => void
}

class SceneErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) return this.props.fallback
    return this.props.children
  }
}

/** Procedural contemporary Indian villa with blueprint -> wireframe -> PBR reveal */
function ContemporaryVilla({
  mode,
  entering,
  reducedMotion,
  viewVariant = 'realistic',
  onStageChange,
}: {
  mode: 'intro' | 'hero'
  entering?: boolean
  reducedMotion?: boolean
  viewVariant?: 'realistic' | 'massing'
  onStageChange?: (stage: number) => void
}) {
  const groupRef = useRef<THREE.Group>(null)
  const waterRef = useRef<THREE.Mesh>(null)
  const progressRef = useRef(mode === 'hero' || reducedMotion ? 1 : 0)
  const settledRef = useRef(mode === 'hero' || reducedMotion)
  const lastStageRef = useRef(-1)

  const materials = useMemo(() => {
    return {
      plaster: new THREE.MeshStandardMaterial({ color: '#f3f1eb', roughness: 0.78, metalness: 0.02, transparent: true }),
      plasterWarm: new THREE.MeshStandardMaterial({ color: '#e6e1d5', roughness: 0.82, metalness: 0.02, transparent: true }),
      basalt: new THREE.MeshStandardMaterial({ color: '#454a48', roughness: 0.88, metalness: 0.05, transparent: true }),
      forestRoof: new THREE.MeshStandardMaterial({ color: '#143d2b', roughness: 0.55, metalness: 0.12, transparent: true }),
      timber: new THREE.MeshStandardMaterial({ color: '#7c5535', roughness: 0.62, metalness: 0.04, transparent: true }),
      glass: new THREE.MeshStandardMaterial({
        color: '#6ca0b8',
        roughness: 0.12,
        metalness: 0.35,
        transparent: true,
        opacity: 0.62,
      }),
      warmGlow: new THREE.MeshStandardMaterial({
        color: '#fde68a',
        emissive: '#f59e0b',
        emissiveIntensity: 0.8,
        roughness: 0.4,
        transparent: true,
      }),
      lawn: new THREE.MeshStandardMaterial({ color: '#3f5a44', roughness: 0.96, metalness: 0, transparent: true }),
      water: new THREE.MeshStandardMaterial({ color: '#3b6e8c', roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.85 }),
      wireframe: new THREE.LineBasicMaterial({ color: '#86efac', transparent: true, opacity: 0.8 }),
    }
  }, [])

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose())
    }
  }, [materials])

  // Helper geometries for crisp architectural wireframe edges
  const edges = useMemo(() => {
    const boxes: Array<{ args: [number, number, number]; pos: [number, number, number] }> = [
      { args: [13, 0.5, 9.5], pos: [0, 0.25, 0] }, // plinth
      { args: [10.5, 3.2, 6.2], pos: [-0.4, 2.1, -0.4] }, // ground volume
      { args: [8.4, 3.0, 5.4], pos: [1.1, 5.2, -0.2] }, // cantilevered upper volume
      { args: [9.4, 0.35, 6.4], pos: [1.1, 6.85, -0.2] }, // deep eave roof slab
      { args: [3.2, 3.0, 2.2], pos: [-3.2, 2.0, 3.1] }, // entry portico canopy
    ]
    return boxes.map((b) => ({
      pos: b.pos,
      geo: new THREE.EdgesGeometry(new THREE.BoxGeometry(...b.args)),
    }))
  }, [])

  useEffect(() => {
    return () => {
      edges.forEach((e) => e.geo.dispose())
    }
  }, [edges])

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)

    // Advance intro sequence: ~4.4s smooth reveal; skip writes once settled
    if (!settledRef.current) {
      if (mode === 'intro' && !reducedMotion && progressRef.current < 1) {
        progressRef.current = Math.min(1, progressRef.current + delta / 4.2)
      }

      const p = progressRef.current
      const wireOpacity = p < 0.15 ? p / 0.15 : p < 0.58 ? 0.9 : Math.max(0, 1 - (p - 0.58) / 0.25)
      const solidOpacity = p < 0.42 ? 0 : Math.min(1, (p - 0.42) / 0.36)
      const landOpacity = p < 0.65 ? 0 : Math.min(1, (p - 0.65) / 0.32)

      materials.wireframe.opacity = wireOpacity * 0.85
      materials.plaster.opacity = solidOpacity
      materials.plasterWarm.opacity = solidOpacity
      materials.basalt.opacity = solidOpacity
      materials.forestRoof.opacity = solidOpacity
      materials.timber.opacity = solidOpacity
      materials.glass.opacity = solidOpacity * 0.62
      materials.warmGlow.opacity = solidOpacity * 0.85
      materials.lawn.opacity = landOpacity
      materials.water.opacity = landOpacity * 0.82

      if (onStageChange) {
        const stage = p < 0.25 ? 0 : p < 0.55 ? 1 : p < 0.82 ? 2 : 3
        if (stage !== lastStageRef.current) {
          lastStageRef.current = stage
          onStageChange(stage)
        }
      }

      if (p >= 1) {
        settledRef.current = true
      }
    }

    // In hero massing mode, show crisp architectural wireframe + muted translucent volumes
    if (mode === 'hero' && viewVariant === 'massing') {
      materials.wireframe.opacity = 0.9
      materials.plaster.opacity = 0.28
      materials.plasterWarm.opacity = 0.28
      materials.basalt.opacity = 0.35
      materials.forestRoof.opacity = 0.45
      materials.timber.opacity = 0.25
      materials.glass.opacity = 0.18
      materials.warmGlow.opacity = 0.08
      materials.lawn.opacity = 0.22
      materials.water.opacity = 0.25
    } else if (mode === 'hero' && viewVariant === 'realistic') {
      materials.wireframe.opacity = 0
      materials.plaster.opacity = 1
      materials.plasterWarm.opacity = 1
      materials.basalt.opacity = 1
      materials.forestRoof.opacity = 1
      materials.timber.opacity = 1
      materials.glass.opacity = 0.62
      materials.warmGlow.opacity = 0.85
      materials.lawn.opacity = 1
      materials.water.opacity = 0.82
    }

    // Subtle water shimmer
    if (waterRef.current && !reducedMotion) {
      waterRef.current.position.y = 0.14 + Math.sin(state.clock.elapsedTime * 1.4) * 0.015
    }

    // Subtle gentle breathing rotation in hero mode
    if (groupRef.current && mode === 'hero' && !reducedMotion && !entering) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.18) * 0.06
    }
  })

  // Timber louver slats
  const louvers = useMemo(() => Array.from({ length: 12 }, (_, i) => -2.2 + i * 0.22), [])

  return (
    <group ref={groupRef}>
      {/* Blueprint Grid (prominent early in intro, subtle in hero) */}
      <Grid
        position={[0, 0.01, 0]}
        args={[36, 36]}
        cellSize={1}
        cellThickness={0.5}
        cellColor={mode === 'intro' ? '#2c5e47' : '#c6d1c8'}
        sectionSize={4}
        sectionThickness={1}
        sectionColor={mode === 'intro' ? '#4f9a74' : '#95a899'}
        fadeDistance={30}
        fadeStrength={1.2}
      />

      {/* Landscape Ground Lawn */}
      <mesh position={[0, -0.05, 0]} receiveShadow material={materials.lawn}>
        <boxGeometry args={[28, 0.1, 22]} />
      </mesh>

      {/* Basalt Stepped Plinth */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow material={materials.basalt}>
        <boxGeometry args={[13, 0.5, 9.5]} />
      </mesh>

      {/* Stone Stepping Pavers */}
      {[-3.4, -3.4, -3.4].map((x, idx) => (
        <mesh key={idx} position={[x, 0.08, 6.2 + idx * 1.4]} receiveShadow material={materials.basalt}>
          <boxGeometry args={[2.1, 0.12, 0.85]} />
        </mesh>
      ))}

      {/* Courtyard Reflecting Pool */}
      <mesh ref={waterRef} position={[2.8, 0.14, 5.4]} receiveShadow material={materials.water}>
        <boxGeometry args={[6.2, 0.18, 2.2]} />
      </mesh>
      <mesh position={[2.8, 0.08, 5.4]} receiveShadow material={materials.basalt}>
        <boxGeometry args={[6.6, 0.12, 2.6]} />
      </mesh>

      {/* Ground Floor Main Volume */}
      <mesh position={[-0.4, 2.1, -0.4]} castShadow receiveShadow material={materials.plasterWarm}>
        <boxGeometry args={[10.5, 3.2, 6.2]} />
      </mesh>

      {/* Double-Height Glazed Living Pavilion */}
      <mesh position={[1.4, 2.1, 2.74]} material={materials.glass}>
        <boxGeometry args={[5.4, 2.7, 0.12]} />
      </mesh>
      <mesh position={[1.4, 2.1, 2.5]} material={materials.warmGlow}>
        <boxGeometry args={[4.6, 2.1, 0.1]} />
      </mesh>
      {/* Window Mullions */}
      {[-0.4, 1.4, 3.2].map((mx) => (
        <mesh key={mx} position={[mx, 2.1, 2.8]} material={materials.forestRoof}>
          <boxGeometry args={[0.1, 2.8, 0.12]} />
        </mesh>
      ))}

      {/* Ground Floor Entry Portico Canopy */}
      <mesh position={[-3.2, 3.55, 3.1]} castShadow receiveShadow material={materials.forestRoof}>
        <boxGeometry args={[3.4, 0.24, 2.4]} />
      </mesh>
      <mesh position={[-4.65, 2.0, 4.1]} castShadow material={materials.basalt}>
        <boxGeometry args={[0.24, 3.0, 0.24]} />
      </mesh>
      <mesh position={[-3.2, 1.75, 2.72]} material={materials.timber}>
        <boxGeometry args={[1.65, 2.5, 0.14]} />
      </mesh>

      {/* Upper Floor Cantilevered Volume */}
      <mesh position={[1.1, 5.2, -0.2]} castShadow receiveShadow material={materials.plaster}>
        <boxGeometry args={[8.4, 3.0, 5.4]} />
      </mesh>

      {/* Upper Floor Deep Eave Forest-Green Roof Slab */}
      <mesh position={[1.1, 6.85, -0.2]} castShadow receiveShadow material={materials.forestRoof}>
        <boxGeometry args={[9.4, 0.34, 6.4]} />
      </mesh>

      {/* Upper Floor Balcony + Glass Balustrade */}
      <mesh position={[-1.4, 3.72, 3.1]} castShadow receiveShadow material={materials.basalt}>
        <boxGeometry args={[4.4, 0.22, 1.8]} />
      </mesh>
      <mesh position={[-1.4, 4.32, 3.92]} material={materials.glass}>
        <boxGeometry args={[4.3, 0.95, 0.08]} />
      </mesh>
      {/* Upper Bedroom Window & Warm Interior */}
      <mesh position={[2.8, 5.25, 2.54]} material={materials.glass}>
        <boxGeometry args={[3.4, 1.9, 0.1]} />
      </mesh>
      <mesh position={[2.8, 5.25, 2.38]} material={materials.warmGlow}>
        <boxGeometry args={[2.8, 1.4, 0.08]} />
      </mesh>

      {/* Architectural Timber Louver Screen */}
      {louvers.map((lx) => (
        <mesh key={lx} position={[lx, 5.2, 2.58]} castShadow material={materials.timber}>
          <boxGeometry args={[0.08, 2.8, 0.22]} />
        </mesh>
      ))}

      {/* Minimal Architectural Trees / Landscaping */}
      {[
        [-8.2, 2.4, -2.5, 1.35],
        [-7.5, 1.8, 4.5, 0.95],
        [8.4, 2.6, -1.8, 1.45],
        [7.6, 1.7, 4.6, 0.9],
      ].map(([tx, ty, tz, s], idx) => (
        <group key={idx} position={[tx, 0, tz]}>
          <mesh position={[0, ty * 0.45, 0]} castShadow material={materials.timber}>
            <cylinderGeometry args={[0.14, 0.22, ty * 0.9, 8]} />
          </mesh>
          <mesh position={[0, ty, 0]} castShadow material={materials.lawn}>
            <icosahedronGeometry args={[s, 1]} />
          </mesh>
        </group>
      ))}

      {/* Blueprint / Wireframe Overlay Edges */}
      {edges.map((e, i) => (
        <lineSegments key={i} position={e.pos} geometry={e.geo} material={materials.wireframe} />
      ))}
    </group>
  )
}

/** Handles smooth camera glide on mouse parallax & ENTER transition */
function CameraRig({ mode, entering, reducedMotion }: { mode: 'intro' | 'hero'; entering?: boolean; reducedMotion?: boolean }) {
  const { camera } = useThree()
  const targetPos = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    if (entering) {
      targetPos.set(-1.5, 2.8, 7.5)
      camera.position.lerp(targetPos, Math.min(1, delta * 3.4))
      camera.lookAt(0, 2.4, 0)
      return
    }
    if (!reducedMotion && mode === 'intro') {
      const mx = state.pointer.x * 0.9
      const my = state.pointer.y * 0.35
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, 14 + mx, delta * 1.6)
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 7.5 + my, delta * 1.6)
    }
  })

  return null
}

export function VillaScene3D({
  mode,
  entering = false,
  reducedMotion = false,
  viewVariant = 'realistic',
  onStageChange,
}: VillaSceneProps) {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768
  const [webglFallback] = useState(() => false)

  const fallback = (
    <div className="flex h-full w-full items-center justify-center bg-[#0f1f18] text-xs font-mono text-[#a7f3d0]">
      FORMSTEAD · 3D Architectural Preview
    </div>
  )

  if (webglFallback) return fallback

  return (
    <SceneErrorBoundary fallback={fallback}>
      <Canvas
        shadows={!isMobile}
        dpr={isMobile ? 1 : [1, 1.25]}
        camera={{ position: mode === 'intro' ? [14, 7.5, 16] : [13.5, 6.8, 15], fov: 38 }}
        gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }}
      >
        <color attach="background" args={[mode === 'intro' ? '#0d1914' : '#edf2ee']} />

        <ambientLight intensity={mode === 'intro' ? 0.58 : 0.78} color={mode === 'intro' ? '#e5f0ea' : '#ffffff'} />
        <directionalLight
          position={[18, 22, 14]}
          intensity={mode === 'intro' ? 1.5 : 1.35}
          color={mode === 'intro' ? '#fff4e0' : '#fffdf8'}
          castShadow={!isMobile}
          shadow-mapSize-width={512}
          shadow-mapSize-height={512}
        />
        <directionalLight position={[-12, 8, -10]} intensity={0.4} color="#8fb8cc" />
        <pointLight position={[1.4, 2.5, 3.2]} intensity={mode === 'intro' ? 14 : 5} color="#fcd34d" distance={14} />

        <ContemporaryVilla
          mode={mode}
          entering={entering}
          reducedMotion={reducedMotion}
          viewVariant={viewVariant}
          onStageChange={onStageChange}
        />

        {!isMobile && (
          <ContactShadows
            position={[0, 0.02, 0]}
            opacity={0.32}
            scale={26}
            blur={2}
            far={10}
            frames={1}
          />
        )}

        <CameraRig mode={mode} entering={entering} reducedMotion={reducedMotion} />

        <OrbitControls
          enableDamping
          dampingFactor={0.07}
          enablePan={false}
          minDistance={8}
          maxDistance={28}
          minPolarAngle={0.35}
          maxPolarAngle={Math.PI / 2 - 0.08}
          target={[0, 2.2, 0]}
        />
      </Canvas>
    </SceneErrorBoundary>
  )
}
