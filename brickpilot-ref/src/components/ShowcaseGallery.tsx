import { useState } from 'react'
import { Maximize2, X } from 'lucide-react'

interface ExampleItem {
  id: string
  category: '2D Plans' | '3D Views' | 'Brief & Structure'
  title: string
  caption: string
  src: string
}

const EXAMPLES: ExampleItem[] = [
  {
    id: 'brief',
    category: 'Brief & Structure',
    title: 'Design Brief Configuration',
    caption: 'Structured residential brief capturing plot dimensions, setbacks, floors, rooms & style preferences.',
    src: '/showcase/02-design-brief.png',
  },
  {
    id: 'gen-2d',
    category: '2D Plans',
    title: 'Generated 2D Floor Plan',
    caption: 'Deterministic floor-plan layout generated inside the buildable envelope with rooms, walls & openings.',
    src: '/showcase/05-generated-2d-plan.png',
  },
  {
    id: 'val-2d',
    category: '2D Plans',
    title: 'Validated 2D Architectural Sheet',
    caption: 'Automated geometry checks verifying setbacks, overlaps, door access, room sizes & circulation.',
    src: '/showcase/06-validated-2d-plan.png',
  },
  {
    id: 'ext-3d',
    category: '3D Views',
    title: '3D Exterior Visualization',
    caption: 'Interactive Three.js residential exterior derived directly from the validated 2D floor plan.',
    src: '/showcase/08-3d-exterior.png',
  },
  {
    id: 'iso-3d',
    category: '3D Views',
    title: '3D Isometric Massing',
    caption: 'Full-site isometric view inspecting setbacks, roof slabs, parking, and landscape proportions.',
    src: '/showcase/09-3d-isometric.png',
  },
  {
    id: 'cut-3d',
    category: '3D Views',
    title: '3D Interior Cutaway',
    caption: 'Slice through upper slabs to inspect internal room zoning, flow, and spatial relationships.',
    src: '/showcase/10-3d-cutaway.png',
  },
  {
    id: 'exp-3d',
    category: '3D Views',
    title: 'Exploded Structural View',
    caption: 'Multi-storey exploded view illustrating stacked floors, cores, slabs, and structural alignment.',
    src: '/showcase/11-exploded-view.png',
  },
]

const CATEGORIES = ['All', '2D Plans', '3D Views', 'Brief & Structure'] as const

export function ShowcaseGallery() {
  const [filter, setFilter] = useState<(typeof CATEGORIES)[number]>('All')
  const [active, setActive] = useState<ExampleItem | null>(null)

  const visible = filter === 'All' ? EXAMPLES : EXAMPLES.filter((e) => e.category === filter)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const selected = filter === cat
            return (
              <button
                key={cat}
                type="button"
                data-motion="none"
                onClick={() => setFilter(cat)}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 font-mono text-[0.68rem] uppercase tracking-[0.1em] transition-colors ${
                  selected
                    ? 'border-accent bg-accent text-white'
                    : 'border-line bg-bg-raised text-ink-dim hover:border-line-strong hover:text-ink'
                }`}
              >
                {cat}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((item) => (
          <div
            key={item.id}
            className="house-preview group flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-bg-raised"
          >
            <button
              type="button"
              data-motion="none"
              onClick={() => setActive(item)}
              className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-bg-inset text-left"
            >
              <img
                src={item.src}
                alt={item.title}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              <span className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                <Maximize2 size={13} />
              </span>
            </button>
            <div className="flex flex-1 flex-col gap-1 p-4">
              <span className="font-mono text-[0.62rem] uppercase tracking-[0.14em] text-accent-muted">
                {item.category}
              </span>
              <h3 className="font-display text-lg text-ink">{item.title}</h3>
              <p className="text-xs leading-relaxed text-ink-dim">{item.caption}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Lightbox Modal */}
      {active && (
        <div
          role="dialog"
          aria-label={active.title}
          onClick={() => setActive(null)}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl overflow-hidden rounded-[var(--radius-card)] border border-white/15 bg-bg-raised shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <div>
                <div className="font-mono text-[0.62rem] uppercase tracking-[0.14em] text-accent-muted">
                  {active.category}
                </div>
                <div className="font-display text-lg text-ink">{active.title}</div>
              </div>
              <button
                type="button"
                onClick={() => setActive(null)}
                aria-label="Close preview"
                className="cursor-pointer rounded-md border border-line p-1.5 text-ink-dim hover:bg-bg-inset hover:text-ink"
              >
                <X size={16} />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-auto bg-[#0d1914] p-2">
              <img src={active.src} alt={active.title} className="mx-auto max-h-[70vh] w-auto rounded" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-xs text-ink-dim">
              <span>{active.caption}</span>
              <button
                type="button"
                onClick={() => setActive(null)}
                className="cursor-pointer rounded border border-line bg-bg-inset px-3 py-1 font-mono text-[0.68rem] uppercase tracking-[0.1em] text-ink hover:bg-bg-raised-2"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
