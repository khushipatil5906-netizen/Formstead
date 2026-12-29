import { translate as translateUi, useLanguage } from '@/lib/i18n/index.ts'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Box,
  Calculator,
  ChevronDown,
  Compass,
  FileText,
  Layers,
  Leaf,
  Lock,
  Ruler,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import { HeroPreview } from '@/components/HeroPreview.tsx'
import { HeroVillaShowcase } from '@/components/cinematic/HeroVillaShowcase.tsx'
import { ShowcaseGallery } from '@/components/ShowcaseGallery.tsx'
import { useIntro } from '@/state/intro.ts'

const CAPABILITIES = [
  {
    icon: Ruler,
    eyebrow: 'Plan',
    title: 'Intelligent 2D Floor Plans',
    body: 'Deterministic layout search respecting setbacks, room minimums, access, and structural support.',
  },
  {
    icon: Box,
    eyebrow: 'Visualize',
    title: 'Interactive 3D & Blender',
    body: 'Real-time Three.js massing, furnished dollhouse cutaway, and optional headless Blender GLB renders.',
  },
  {
    icon: Calculator,
    eyebrow: 'Estimate',
    title: 'Quantities & Cost (BOQ)',
    body: 'Measured IFC-style take-offs priced through 19 specification groups with CSV/Excel export.',
  },
  {
    icon: Zap,
    eyebrow: 'Plan Services',
    title: 'MEP, Water & Drainage',
    body: 'Interactive 2D/3D electrical, water supply, and drainage routing with automated clash detection.',
  },
  {
    icon: Leaf,
    eyebrow: 'Assess',
    title: 'Social Impact & Sustainability',
    body: 'Water balance, PM Surya Ghar solar potential, embodied carbon deltas, and accessibility checks.',
  },
]

const PIPELINE = [
  { n: '01', title: 'Brief', desc: 'Plot size (incl. Guntha), setbacks, household, levels, rooms & style.' },
  { n: '02', title: 'Directions', desc: 'Compare validated plan shapes and exterior design families.' },
  { n: '03', title: '2D Plan', desc: 'Per-floor SVG drawing, layer presets, schedule & validation.' },
  { n: '04', title: '3D Massing', desc: 'Same-geometry Three.js model, dollhouse & Blender renders.' },
  { n: '05', title: 'Utilities', desc: 'Electrical, water supply & drainage routing with clash checks.' },
  { n: '06', title: 'Finishes & Cost', desc: 'Specification catalogue, measured BOQ & regional rate estimates.' },
  { n: '07', title: 'AI Interior', desc: 'Room-level 360° panorama previews from the validated plan.' },
  { n: '08', title: 'Report', desc: 'Branded PDF feasibility dossier with drawings & full BOQ.' },
  { n: '09', title: 'Social Impact', desc: 'Water, solar, carbon & universal accessibility benchmarks.' },
]

const FAQS = [
  {
    q: 'Do the 2D plan, 3D model, BOQ, and PDF report share the same geometry?',
    a: 'Yes. Every downstream output—SVG drawings, Three.js massing, Blender GLB exports, MEP routes, quantity take-off, BOQ costing, and PDF reports—derives from the single validated Design model.',
  },
  {
    q: 'Are generated plans ready for municipal permits or construction?',
    a: 'No. Outputs are preliminary concept and feasibility studies. A licensed architect, structural engineer, and MEP consultant must verify and stamp drawings before permits or construction.',
  },
  {
    q: 'How do I access the Formstead planning application?',
    a: 'This site is the public Formstead product showcase. The full planning workspace is restricted to authorized users through the server-authenticated access portal.',
  },
  {
    q: 'How are construction costs and sustainability metrics labelled?',
    a: 'Costs are concept estimates (±15%) grounded in configurable regional datasets. Sustainability and social impact scores are transparent feasibility benchmarks, not certified IGBC/GRIHA ratings.',
  },
]

export function Landing() {
  useLanguage((s) => s.language)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const replayIntro = useIntro((s) => s.replayIntro)

  return (
    <div className="mx-auto max-w-[1400px] px-6 md:px-10">
      {/* HERO */}
      <section
        id="overview"
        className="grid min-w-0 grid-cols-1 items-center gap-14 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:py-20"
      >
        <div className="min-w-0">
          <div className="mb-7 flex items-center gap-3">
            <span className="h-px w-8 bg-accent" />
            <span className="label text-accent">{translateUi('Residential Concept & Feasibility Studio')}</span>
          </div>

          <h1 className="font-display text-[clamp(2.5rem,5.6vw,4.35rem)] font-medium leading-[1.06] tracking-[-0.02em]">
            {translateUi('Design Smarter. Build Better. Before You Build')}
            <span className="text-accent-muted">.</span>
          </h1>

          <p className="mt-6 max-w-lg text-base leading-relaxed text-ink-dim sm:text-lg">
            {translateUi(
              'From your first residential requirement to a validated architectural concept, estimated construction cost, and sustainability assessment — plan your home with confidence.',
            )}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href="#examples"
              className="motion-button inline-flex items-center gap-2 rounded-[var(--radius-card)] bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent-hot"
            >
              {translateUi('Explore Live Examples')}
            </a>
            <a
              href="#capabilities"
              className="motion-button inline-flex items-center gap-2 rounded-[var(--radius-card)] border border-line-strong bg-bg-raised px-5 py-2.5 text-sm font-medium text-ink hover:bg-bg-inset"
            >
              {translateUi('Explore Capabilities')}
            </a>
          </div>

          <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-5">
            <div>
              <div className="label">{translateUi('Single Source')}</div>
              <div className="mt-1 text-xs font-medium text-ink">{translateUi('2D · 3D · BOQ · PDF')}</div>
            </div>
            <div>
              <div className="label">{translateUi('Plot Units')}</div>
              <div className="mt-1 text-xs font-medium text-ink">{translateUi('m² · sq.ft · Guntha')}</div>
            </div>
            <div>
              <div className="label">{translateUi('Cost Engine')}</div>
              <div className="mt-1 text-xs font-medium text-ink">{translateUi('19 Spec Groups')}</div>
            </div>
          </div>
        </div>

        <div className="min-w-0 lg:pl-4">
          <HeroVillaShowcase />
        </div>
      </section>

      {/* LIVE PRODUCT EXAMPLES */}
      <section id="examples" className="border-t border-line py-14">
        <div className="mb-8 max-w-2xl">
          <div className="label text-accent-muted">{translateUi('Live Product Examples')}</div>
          <h2 className="mt-1.5 font-display text-2xl sm:text-3xl">
            {translateUi('Real captures from the Formstead studio')}
          </h2>
          <p className="mt-2 text-sm text-ink-dim">
            {translateUi('Explore actual 2D floor plans, validated architectural sheets, 3D exteriors, cutaways, and exploded views produced by the platform.')}
          </p>
        </div>
        <ShowcaseGallery />
      </section>

      {/* ARCHITECTURAL STUDY SHEET PREVIEW */}
      <section id="study-sheet" className="border-t border-line py-14">
        <div className="mb-8 max-w-2xl">
          <div className="label text-accent-muted">{translateUi('Feasibility Study Sheet')}</div>
          <h2 className="mt-1.5 font-display text-2xl sm:text-3xl">
            {translateUi('Measured geometry, setbacks & schedules — not guesswork')}
          </h2>
        </div>
        <HeroPreview />
      </section>

      {/* FIVE CORE CAPABILITIES */}
      <section id="capabilities" className="border-t border-line py-14">
        <div className="mb-8 max-w-2xl">
          <div className="label text-accent-muted">{translateUi('Platform Capabilities')}</div>
          <h2 className="mt-1.5 font-display text-2xl sm:text-3xl">
            {translateUi('Five integrated planning, engineering & feasibility pillars')}
          </h2>
        </div>

        <div className="grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line md:grid-cols-3 lg:grid-cols-5">
          {CAPABILITIES.map(({ icon: Icon, eyebrow, title, body }) => (
            <div key={title} className="flex flex-col justify-between bg-bg-raised px-5 py-6">
              <div>
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-bg-inset text-accent">
                  <Icon size={18} strokeWidth={1.75} />
                </div>
                <div className="label mt-4 text-accent-muted">{translateUi(eyebrow)}</div>
                <h3 className="mt-1 font-display text-lg text-ink">{translateUi(title)}</h3>
                <p className="mt-2 text-xs leading-relaxed text-ink-dim">{translateUi(body)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 9-STAGE END-TO-END WORKFLOW */}
      <section id="workflow" className="border-t border-line py-14">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="label text-accent-muted">{translateUi('Validated Design Pipeline')}</div>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl">
              {translateUi('One connected studio from brief to PDF report')}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PIPELINE.map((stage) => (
            <div
              key={stage.n}
              className="rounded-[var(--radius-card)] border border-line bg-bg-raised px-5 py-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-xs font-medium text-accent-muted">{stage.n}</span>
                <FileText size={13} className="text-ink-faint" />
              </div>
              <h3 className="mt-1.5 font-display text-lg text-ink">{translateUi(stage.title)}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-dim">{translateUi(stage.desc)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* BENEFITS */}
      <section className="grid gap-5 border-t border-line py-14 md:grid-cols-2">
        <div className="rounded-[var(--radius-card)] border border-line bg-bg-raised p-6">
          <div className="inline-flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.12em] text-accent">
            <ShieldCheck size={14} /> {translateUi('For Homeowners')}
          </div>
          <h3 className="mt-2 font-display text-xl text-ink">{translateUi('Clarity before committing capital')}</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-dim">
            <li>• {translateUi('Test Guntha and square-metre plots with mandatory setbacks.')}</li>
            <li>• {translateUi('Walk through rooms in 3D and 360° interiors before construction.')}</li>
            <li>• {translateUi('Review transparent concept cost bands and water/solar savings.')}</li>
          </ul>
        </div>
        <div className="rounded-[var(--radius-card)] border border-line bg-bg-raised p-6">
          <div className="inline-flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.12em] text-accent-muted">
            <Layers size={14} /> {translateUi('For Architects & Engineers')}
          </div>
          <h3 className="mt-2 font-display text-xl text-ink">{translateUi('Deterministic concept & feasibility sprints')}</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-dim">
            <li>• {translateUi('Generate diverse validated directions backed by hard geometry rules.')}</li>
            <li>• {translateUi('Export vector SVGs, A3 sheets, GLB/.blend scenes, and BOQ CSV/Excel.')}</li>
            <li>• {translateUi('Keep 2D, 3D, utilities, cost, and reports synchronized automatically.')}</li>
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-line py-14">
        <div className="max-w-3xl">
          <div className="label text-accent-muted">{translateUi('FAQ')}</div>
          <h2 className="mt-1.5 mb-6 font-display text-2xl sm:text-3xl">
            {translateUi('Common questions')}
          </h2>
          <div className="space-y-2.5">
            {FAQS.map((f, idx) => (
              <div key={f.q} className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-bg-raised">
                <button
                  type="button"
                  data-motion="none"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="flex w-full cursor-pointer items-center justify-between px-5 py-3.5 text-left text-sm font-medium text-ink"
                >
                  <span>{translateUi(f.q)}</span>
                  <ChevronDown
                    size={15}
                    className={`shrink-0 text-ink-faint transition-transform ${openFaq === idx ? 'rotate-180' : ''}`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="border-t border-line px-5 py-3 text-xs leading-relaxed text-ink-dim">
                    {translateUi(f.a)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="flex flex-col items-start justify-between gap-4 border-t border-line py-10 text-xs text-ink-faint sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <Compass size={15} className="text-accent" />
          <span>
            <strong className="font-medium text-ink">Formstead</strong> —{' '}
            {translateUi('Concept & feasibility only — a licensed architect and engineers must verify before permits.')}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-5 font-mono text-[0.68rem] uppercase tracking-[0.1em]">
          <button
            type="button"
            onClick={() => {
              window.scrollTo({ top: 0, behavior: 'smooth' })
              replayIntro()
            }}
            className="cursor-pointer hover:text-accent"
          >
            {translateUi('Replay Intro')}
          </button>
          <a href="#capabilities" className="hover:text-accent">{translateUi('Capabilities')}</a>
          <a href="#workflow" className="hover:text-accent">{translateUi('Workflow')}</a>
          <Link to="/access" className="inline-flex items-center gap-1 text-ink-faint hover:text-accent">
            <Lock size={11} /> {translateUi('Authorized Access')}
          </Link>
        </div>
      </footer>
    </div>
  )
}
