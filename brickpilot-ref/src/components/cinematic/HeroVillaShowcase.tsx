import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Box, Calculator, Leaf, Ruler, Zap } from 'lucide-react'
import { useIntro } from '@/state/intro.ts'
import type { SampleProjectData } from '@/lib/impact/sampleProject.ts'

const VillaScene3D = lazy(() =>
  import('./VillaScene3D.tsx').then((m) => ({ default: m.VillaScene3D })),
)
const Plan2DPanel = lazy(() =>
  import('./ShowcasePanels.tsx').then((m) => ({ default: m.Plan2DPanel })),
)
const MEPPanel = lazy(() =>
  import('./ShowcasePanels.tsx').then((m) => ({ default: m.MEPPanel })),
)
const BOQPanel = lazy(() =>
  import('./ShowcasePanels.tsx').then((m) => ({ default: m.BOQPanel })),
)
const SustainabilityPanel = lazy(() =>
  import('./ShowcasePanels.tsx').then((m) => ({ default: m.SustainabilityPanel })),
)

const HOTSPOTS = [
  {
    id: 'plan',
    label: '2D Plan',
    detail: 'Generated floor plan from Formstead’s deterministic layout engine with labels, dimensions & checks.',
    icon: Ruler,
    pos: 'left-[14%] top-[62%]',
  },
  {
    id: 'massing',
    label: '3D Massing',
    detail: 'Interactive 3D contemporary villa — toggle between Realistic Materials and Massing Wireframe.',
    icon: Box,
    pos: 'left-[52%] top-[24%]',
  },
  {
    id: 'mep',
    label: 'MEP Routes',
    detail: 'Electrical, water supply, drainage & fire alarm routing generated from the same floor plan.',
    icon: Zap,
    pos: 'left-[72%] top-[54%]',
  },
  {
    id: 'boq',
    label: 'BOQ & Cost',
    detail: 'Real quantity take-off & trade-wise Bill of Quantities in ₹ (±15% concept estimate).',
    icon: Calculator,
    pos: 'left-[34%] top-[74%]',
  },
  {
    id: 'impact',
    label: 'Sustainability',
    detail: 'Live rainwater balance, cool-roof heat cut, embodied carbon & accessibility audit.',
    icon: Leaf,
    pos: 'left-[64%] top-[72%]',
  },
] as const

type FeatureId = (typeof HOTSPOTS)[number]['id']

export function HeroVillaShowcase() {
  const [active, setActive] = useState<FeatureId>('massing')
  const [viewVariant, setViewVariant] = useState<'realistic' | 'massing'>('realistic')
  const [reducedMotion, setReducedMotion] = useState(false)
  const [inView, setInView] = useState(true)
  const [sample, setSample] = useState<SampleProjectData | null>(null)
  const [loadingSample, setLoadingSample] = useState(false)
  const introOpen = useIntro((s) => s.introOpen)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  // Pause 3D rendering when scrolled out of view
  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const selectFeature = async (id: FeatureId) => {
    setActive(id)
    if (id !== 'massing' && !sample && !loadingSample) {
      setLoadingSample(true)
      try {
        const mod = await import('@/lib/impact/sampleProject.ts')
        setSample(mod.getSampleProjectData())
      } finally {
        setLoadingSample(false)
      }
    }
  }

  const current = HOTSPOTS.find((h) => h.id === active) ?? HOTSPOTS[1]
  // Never run two WebGL canvases at once (intro vs hero)
  const mount3D = !introOpen && inView

  return (
    <div
      ref={containerRef}
      className="house-viewer relative overflow-hidden rounded-[var(--radius-card)] border border-line-strong bg-[#edf2ee] shadow-sm"
    >
      {/* Top Studio Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-bg-raised/95 px-3 py-2 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          {active !== 'massing' ? (
            <button
              type="button"
              data-motion="none"
              onClick={() => setActive('massing')}
              className="cursor-pointer inline-flex items-center gap-1 rounded border border-line bg-bg-inset px-2 py-0.5 font-mono text-[0.62rem] uppercase tracking-[0.1em] text-accent hover:bg-accent hover:text-white"
            >
              <ArrowLeft size={11} /> Back to 3D
            </button>
          ) : (
            <span className="h-2 w-2 rounded-full bg-accent-muted" />
          )}
          <span className="font-mono text-[0.66rem] uppercase tracking-[0.12em] text-ink">
            {current.label} · Interactive Studio
          </span>
        </div>

        {/* Mode toggle when in 3D view */}
        {active === 'massing' ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-motion="none"
              onClick={() => setViewVariant('realistic')}
              className={`cursor-pointer rounded px-2 py-0.5 font-mono text-[0.6rem] uppercase ${
                viewVariant === 'realistic'
                  ? 'bg-accent text-white'
                  : 'bg-bg-inset text-ink-dim hover:text-ink'
              }`}
            >
              Realistic
            </button>
            <button
              type="button"
              data-motion="none"
              onClick={() => setViewVariant('massing')}
              className={`cursor-pointer rounded px-2 py-0.5 font-mono text-[0.6rem] uppercase ${
                viewVariant === 'massing'
                  ? 'bg-accent text-white'
                  : 'bg-bg-inset text-ink-dim hover:text-ink'
              }`}
            >
              Massing
            </button>
          </div>
        ) : (
          <span className="sheet-tag text-accent">LIVE ENGINE</span>
        )}
      </div>

      {/* Main Showcase Viewport (fixed height so switching feels seamless) */}
      <div className="relative h-[390px] w-full sm:h-[440px]">
        {/* 3D Villa Layer — stays mounted for instant toggle back */}
        <div
          className={`absolute inset-0 transition-opacity duration-200 ${
            active === 'massing' ? 'opacity-100 z-10' : 'pointer-events-none opacity-0 z-0'
          }`}
        >
          {mount3D ? (
            <Suspense
              fallback={
                <img
                  src="/showcase/08-3d-exterior.png"
                  alt="Formstead 3D villa preview"
                  className="h-full w-full object-cover"
                />
              }
            >
              <VillaScene3D
                mode="hero"
                reducedMotion={reducedMotion}
                activeHotspot={active}
                viewVariant={viewVariant}
              />
            </Suspense>
          ) : (
            <img
              src="/showcase/08-3d-exterior.png"
              alt="Formstead 3D villa preview"
              className="h-full w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          )}

          {/* Hotspots overlay on the 3D scene */}
          {HOTSPOTS.map((spot) => {
            const isSelected = spot.id === active
            const Icon = spot.icon
            return (
              <button
                key={spot.id}
                type="button"
                data-motion="none"
                onClick={() => void selectFeature(spot.id)}
                className={`absolute ${spot.pos} -translate-x-1/2 -translate-y-1/2 cursor-pointer inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[0.62rem] uppercase tracking-[0.08em] shadow-sm backdrop-blur-sm transition-all ${
                  isSelected
                    ? 'border-accent bg-accent text-white scale-105'
                    : 'border-line-strong bg-white/92 text-ink hover:bg-white'
                }`}
              >
                <Icon size={11} />
                <span className="hidden sm:inline">{spot.label}</span>
              </button>
            )
          })}
        </div>

        {/* In-Place Generated Panels */}
        {active !== 'massing' && (
          <div className="absolute inset-0 z-20 flex flex-col bg-white">
            {loadingSample || !sample ? (
              <div className="flex h-full w-full items-center justify-center font-mono text-xs uppercase tracking-[0.14em] text-accent">
                Generating {current.label} from Formstead engine…
              </div>
            ) : (
              <Suspense
                fallback={
                  <div className="flex h-full w-full items-center justify-center font-mono text-xs text-ink-faint">
                    Loading {current.label} view…
                  </div>
                }
              >
                {active === 'plan' && <Plan2DPanel sample={sample} />}
                {active === 'mep' && <MEPPanel sample={sample} />}
                {active === 'boq' && <BOQPanel sample={sample} />}
                {active === 'impact' && <SustainabilityPanel sample={sample} />}
              </Suspense>
            )}
          </div>
        )}
      </div>

      {/* Quick Feature Switcher Rail (always visible for rapid switching) */}
      <div className="flex overflow-x-auto border-t border-line bg-bg-inset/70 px-2 py-1.5 gap-1">
        {HOTSPOTS.map((spot) => {
          const Icon = spot.icon
          const selected = spot.id === active
          return (
            <button
              key={spot.id}
              type="button"
              data-motion="none"
              onClick={() => void selectFeature(spot.id)}
              className={`flex flex-none cursor-pointer items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[0.62rem] uppercase tracking-[0.08em] transition-colors ${
                selected
                  ? 'bg-accent text-white'
                  : 'text-ink-dim hover:bg-white hover:text-ink'
              }`}
            >
              <Icon size={11} />
              {spot.label}
            </button>
          )
        })}
      </div>

      {/* Bottom Info Panel */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-bg-raised px-4 py-3 text-xs">
        <div className="min-w-0">
          <span className="font-mono text-[0.65rem] uppercase tracking-[0.12em] text-accent-muted">
            {current.label} · Interactive Demonstration
          </span>
          <p className="mt-0.5 text-ink-dim">{current.detail}</p>
        </div>
        {active !== 'massing' && (
          <button
            type="button"
            data-motion="none"
            onClick={() => setActive('massing')}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-line-strong bg-bg-inset px-3 py-1.5 font-mono text-[0.68rem] uppercase tracking-[0.1em] text-accent transition-colors hover:bg-accent hover:text-white"
          >
            <ArrowLeft size={12} /> Back to 3D View
          </button>
        )}
      </div>
    </div>
  )
}
