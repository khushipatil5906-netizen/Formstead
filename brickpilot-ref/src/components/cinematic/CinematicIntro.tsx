import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowRight, Compass, Move } from 'lucide-react'
import { useIntro } from '@/state/intro.ts'

const VillaScene3D = lazy(() =>
  import('./VillaScene3D.tsx').then((m) => ({ default: m.VillaScene3D })),
)

export function CinematicIntro() {
  const introOpen = useIntro((s) => s.introOpen)
  const entering = useIntro((s) => s.entering)
  const dismissIntro = useIntro((s) => s.dismissIntro)
  const startEnterTransition = useIntro((s) => s.startEnterTransition)
  const [stage, setStage] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    if (mq.matches) setStage(3)
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  // Ensure CTA & headline reveal gracefully even on slow devices
  useEffect(() => {
    if (!introOpen) return
    const t = window.setTimeout(() => setStage(3), 4200)
    return () => window.clearTimeout(t)
  }, [introOpen])

  if (!introOpen) return null

  return (
    <div
      role="dialog"
      aria-label="FORMSTEAD Opening Experience"
      className={`fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden bg-[#0d1914] text-white transition-opacity duration-700 ${
        entering ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Interactive Full-Screen 3D Villa Background */}
      <div className="absolute inset-0">
        <Suspense
          fallback={
            <div className="flex h-full w-full items-center justify-center bg-[#0d1914]">
              <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#86efac]">
                Loading 3D Architectural Scene…
              </div>
            </div>
          }
        >
          <VillaScene3D
            mode="intro"
            entering={entering}
            reducedMotion={reducedMotion}
            onStageChange={setStage}
          />
        </Suspense>
      </div>

      {/* Subtle Gradient Vignettes for Readability */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d1914]/90 via-[#0d1914]/20 to-[#0d1914]/55" />

      {/* Top Bar: Brand + Skip Intro */}
      <div className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10">
        <div
          className={`flex items-center gap-3 transition-all duration-700 ${
            stage >= 0 ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
          }`}
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#4f9a74]/60 bg-[#143d2b]/90 text-[#d1fae5]">
            <Compass size={16} />
          </div>
          <div className="leading-none">
            <div className="font-display text-lg tracking-tight text-white">FORMSTEAD</div>
            <div className="mt-0.5 font-mono text-[0.62rem] uppercase tracking-[0.18em] text-[#a7f3d0]">
              Residential Concept &amp; Feasibility Studio
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={dismissIntro}
          className="cursor-pointer rounded-full border border-white/25 bg-black/25 px-4 py-1.5 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-white/90 backdrop-blur-sm transition-colors hover:border-white/60 hover:bg-white/10"
        >
          Skip Intro
        </button>
      </div>

      {/* Bottom Hero Title & Enter CTA */}
      <div className="relative z-10 mx-auto w-full max-w-[1400px] px-6 pb-10 sm:px-10 sm:pb-14">
        <div className="max-w-2xl space-y-4">
          <div
            className={`font-mono text-[0.68rem] uppercase tracking-[0.22em] text-[#86efac] transition-all duration-700 ${
              stage >= 1 ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
            }`}
          >
            {stage < 2
              ? 'Drafting Blueprint Geometry…'
              : stage < 3
                ? 'Applying Architectural Materials…'
                : 'Contemporary Residence · Interactive 3D Concept'}
          </div>

          <h1
            className={`font-display text-[clamp(2.4rem,5.5vw,4.4rem)] font-medium leading-[1.04] tracking-[-0.02em] text-white transition-all duration-700 ${
              stage >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
            }`}
          >
            Imagine. Design. Evaluate. Build.
          </h1>

          <p
            className={`max-w-lg text-sm leading-relaxed text-white/80 transition-all duration-700 sm:text-base ${
              stage >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
            }`}
          >
            Your vision of home, thoughtfully planned before the first brick.
          </p>

          <div
            className={`flex flex-wrap items-center gap-4 pt-3 transition-all duration-700 ${
              stage >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
            }`}
          >
            <button
              type="button"
              onClick={startEnterTransition}
              className="group inline-flex cursor-pointer items-center gap-2.5 rounded-md bg-[#1f7a52] px-6 py-3 font-mono text-xs font-medium uppercase tracking-[0.14em] text-white shadow-lg transition-all hover:bg-[#176140]"
            >
              Explore Formstead
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
            </button>

            <span className="inline-flex items-center gap-1.5 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-white/60">
              <Move size={13} /> Drag to orbit · Scroll to zoom
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
