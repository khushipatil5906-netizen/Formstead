import { useMemo, useState } from 'react'
import { CheckCircle2, Droplets, Flame, Leaf, ShieldCheck, Sun, Waves, Zap, ZoomIn, ZoomOut } from 'lucide-react'
import { FloorDrawing } from '@/lib/draw/FloorDrawing.tsx'
import { utilityFloor } from '@/lib/utilities/plan.ts'
import { buildImpactSummary } from '@/lib/impact/summary.ts'
import type { SampleProjectData } from '@/lib/impact/sampleProject.ts'

function formatINR(amount: number, compact = false): string {
  if (!Number.isFinite(amount)) return '₹0'
  if (compact) {
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount))
}

export function Plan2DPanel({ sample }: { sample: SampleProjectData }) {
  const floors = sample.result.design.floors
  const [floorIdx, setFloorIdx] = useState(0)
  const [zoom, setZoom] = useState(1)

  const floor = floors[floorIdx] ?? floors[0]
  const roomCount = floor.rooms.filter((r) => !r.outdoor).length
  const totalArea = floor.rooms.reduce((acc, r) => acc + (r.area || 0), 0)

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-bg-inset/70 px-3 py-2 text-[0.68rem]">
        <div className="flex items-center gap-1">
          {floors.map((f, i) => (
            <button
              key={f.level}
              type="button"
              data-motion="none"
              onClick={() => setFloorIdx(i)}
              className={`cursor-pointer rounded px-2.5 py-1 font-mono uppercase tracking-[0.08em] ${
                floorIdx === i ? 'bg-accent text-white' : 'bg-white text-ink-dim border border-line'
              }`}
            >
              {f.level === 0 ? 'Ground' : `Level ${f.level}`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="hidden font-mono text-ink-faint sm:inline">
            {roomCount} rooms · {Math.round(totalArea)} m²
          </span>
          <button
            type="button"
            data-motion="none"
            onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
            className="cursor-pointer rounded border border-line bg-white p-1 text-ink-dim hover:text-ink"
            aria-label="Zoom out"
          >
            <ZoomOut size={13} />
          </button>
          <span className="w-9 text-center font-mono text-ink">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            data-motion="none"
            onClick={() => setZoom((z) => Math.min(2, +(z + 0.15).toFixed(2)))}
            className="cursor-pointer rounded border border-line bg-white p-1 text-ink-dim hover:text-ink"
            aria-label="Zoom in"
          >
            <ZoomIn size={13} />
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-auto bg-white p-2">
        <div
          className="h-full w-full origin-top-left transition-transform duration-150"
          style={{ transform: `scale(${zoom})` }}
        >
          <FloorDrawing
            floor={floor}
            model={sample.result.model}
            siteFeatures={sample.result.design.siteFeatures}
            theme="paper"
            showLabels
            showDimensions
          />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-line bg-bg-raised px-3 py-1.5 font-mono text-[0.62rem] text-ink-faint">
        <span>Real engine output: {sample.brief.project.name}</span>
        <span className="text-ok">
          {sample.report.hardChecksPass ? '✓ Hard checks pass' : '⚠ Review required'}
        </span>
      </div>
    </div>
  )
}

export function MEPPanel({ sample }: { sample: SampleProjectData }) {
  const floors = sample.result.design.floors
  const [floorIdx, setFloorIdx] = useState(0)
  const [showElec, setShowElec] = useState(true)
  const [showWater, setShowWater] = useState(true)
  const [showDrain, setShowDrain] = useState(true)
  const [showFire, setShowFire] = useState(false)

  const floor = floors[floorIdx] ?? floors[0]
  const uFloor = useMemo(() => {
    try {
      return utilityFloor(sample.result.design, floor.level, sample.brief)
    } catch {
      return null
    }
  }, [sample, floor.level])

  const bounds = useMemo(() => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    for (const r of floor.rooms) {
      minX = Math.min(minX, r.rect.x)
      minY = Math.min(minY, r.rect.y)
      maxX = Math.max(maxX, r.rect.x + r.rect.w)
      maxY = Math.max(maxY, r.rect.y + r.rect.h)
    }
    if (!Number.isFinite(minX)) return { x: 0, y: 0, w: 12000, h: 12000 }
    const pad = 1200
    return { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 }
  }, [floor])

  const layerColors: Record<string, string> = {
    electrical: '#DC2626',
    water_supply: '#2563EB',
    drainage: '#8B5A2B',
    fire_alarm: '#D97706',
  }

  const runs = (uFloor?.utilities ?? []).filter((u) => {
    if (u.layer === 'electrical') return showElec
    if (u.layer === 'water_supply') return showWater
    if (u.layer === 'drainage') return showDrain
    if (u.layer === 'fire_alarm') return showFire
    return false
  })

  const symbols = (uFloor?.symbols ?? []).filter((s) => {
    if (s.layer === 'electrical') return showElec
    if (s.layer === 'water_supply') return showWater
    if (s.layer === 'drainage') return showDrain
    if (s.layer === 'fire_alarm') return showFire
    return false
  })

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-bg-inset/70 px-3 py-2 text-[0.65rem]">
        <div className="flex items-center gap-1">
          {floors.map((f, i) => (
            <button
              key={f.level}
              type="button"
              data-motion="none"
              onClick={() => setFloorIdx(i)}
              className={`cursor-pointer rounded px-2 py-1 font-mono uppercase ${
                floorIdx === i ? 'bg-accent text-white' : 'bg-white text-ink-dim border border-line'
              }`}
            >
              {f.level === 0 ? 'Ground' : `L${f.level}`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono">
          <button
            type="button"
            data-motion="none"
            onClick={() => setShowElec((v) => !v)}
            className={`cursor-pointer inline-flex items-center gap-1 rounded border px-2 py-0.5 ${
              showElec ? 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]' : 'border-line bg-white text-ink-faint'
            }`}
          >
            <Zap size={10} /> Elec
          </button>
          <button
            type="button"
            data-motion="none"
            onClick={() => setShowWater((v) => !v)}
            className={`cursor-pointer inline-flex items-center gap-1 rounded border px-2 py-0.5 ${
              showWater ? 'border-[#bfdbfe] bg-[#eff6ff] text-[#1e40af]' : 'border-line bg-white text-ink-faint'
            }`}
          >
            <Droplets size={10} /> Water
          </button>
          <button
            type="button"
            data-motion="none"
            onClick={() => setShowDrain((v) => !v)}
            className={`cursor-pointer inline-flex items-center gap-1 rounded border px-2 py-0.5 ${
              showDrain ? 'border-[#d6c2ae] bg-[#fdf6ef] text-[#7c4a1d]' : 'border-line bg-white text-ink-faint'
            }`}
          >
            <Waves size={10} /> Drain
          </button>
          <button
            type="button"
            data-motion="none"
            onClick={() => setShowFire((v) => !v)}
            className={`cursor-pointer inline-flex items-center gap-1 rounded border px-2 py-0.5 ${
              showFire ? 'border-[#fde68a] bg-[#fffbeb] text-[#92400e]' : 'border-line bg-white text-ink-faint'
            }`}
          >
            <Flame size={10} /> Fire
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden bg-[#fafbf9] p-2">
        <svg viewBox={`${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`} className="h-full w-full">
          {floor.rooms.map((r) => (
            <g key={r.id}>
              <rect
                x={r.rect.x}
                y={r.rect.y}
                width={r.rect.w}
                height={r.rect.h}
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="90"
              />
              <text
                x={r.rect.x + r.rect.w / 2}
                y={r.rect.y + r.rect.h / 2}
                textAnchor="middle"
                fontSize="360"
                fill="#64748B"
                fontFamily="IBM Plex Mono, monospace"
              >
                {r.name}
              </text>
            </g>
          ))}

          {runs.map((run) => (
            <polyline
              key={run.id}
              fill="none"
              stroke={layerColors[run.layer] ?? '#143d2b'}
              strokeWidth="120"
              strokeDasharray={run.layer === 'drainage' ? '260 160' : run.layer === 'fire_alarm' ? '120 140' : undefined}
              opacity={0.9}
              points={run.path.map((p) => `${p.x},${p.y}`).join(' ')}
            />
          ))}

          {symbols.map((sym) => (
            <circle
              key={sym.id}
              cx={sym.position.x}
              cy={sym.position.y}
              r="180"
              fill={layerColors[sym.layer] ?? '#143d2b'}
              stroke="#FFFFFF"
              strokeWidth="65"
            />
          ))}
        </svg>
      </div>

      <div className="flex items-center justify-between border-t border-line bg-bg-raised px-3 py-1.5 font-mono text-[0.62rem] text-ink-faint">
        <span>{runs.length} routed runs · {symbols.length} devices/fixtures shown</span>
        <span>HVAC routing not yet active</span>
      </div>
    </div>
  )
}

export function BOQPanel({ sample }: { sample: SampleProjectData }) {
  const cost = sample.cost
  const maxTrade = Math.max(1, ...cost.tradeTotals.map((t) => t.amount))

  return (
    <div className="flex h-full flex-col overflow-hidden bg-white">
      <div className="grid grid-cols-3 gap-2 border-b border-line bg-bg-inset/70 p-3 text-xs">
        <div className="rounded border border-line bg-white px-2.5 py-2">
          <div className="font-mono text-[0.6rem] uppercase text-ink-faint">Concept Total</div>
          <div className="font-display text-lg font-medium text-accent">{formatINR(cost.expected, true)}</div>
        </div>
        <div className="rounded border border-line bg-white px-2.5 py-2">
          <div className="font-mono text-[0.6rem] uppercase text-ink-faint">Range (±15%)</div>
          <div className="mt-1 font-mono text-[0.68rem] text-ink">
            {formatINR(cost.total.low, true)} – {formatINR(cost.total.high, true)}
          </div>
        </div>
        <div className="rounded border border-line bg-white px-2.5 py-2">
          <div className="font-mono text-[0.6rem] uppercase text-ink-faint">Rate / sq.ft</div>
          <div className="font-display text-lg font-medium text-ink">{formatINR(cost.ratePerSqft)}</div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Trade Share Bars */}
        <div className="space-y-1.5">
          {cost.tradeTotals.slice(0, 5).map((t) => (
            <div key={t.trade} className="space-y-0.5 text-[0.68rem]">
              <div className="flex justify-between">
                <span className="font-medium capitalize text-ink">{t.trade}</span>
                <span className="font-mono text-ink-dim">{formatINR(t.amount, true)}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded bg-bg-inset">
                <div className="h-full bg-accent" style={{ width: `${Math.round((t.amount / maxTrade) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>

        {/* Readable BOQ Line Table */}
        <div className="overflow-x-auto rounded border border-line">
          <table className="w-full text-left text-[0.66rem]">
            <thead className="border-b border-line bg-bg-inset font-mono uppercase text-ink-faint">
              <tr>
                <th className="px-2 py-1.5">Item</th>
                <th className="px-2 py-1.5 text-right">Qty</th>
                <th className="px-2 py-1.5 text-right">Rate</th>
                <th className="px-2 py-1.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {cost.boq.slice(0, 8).map((line) => (
                <tr key={line.id}>
                  <td className="px-2 py-1.5 text-ink">{line.label}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-ink-dim">
                    {line.quantity.toFixed(1)} {line.unit}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono text-ink-dim">{formatINR(line.rate)}</td>
                  <td className="px-2 py-1.5 text-right font-mono font-medium text-ink">
                    {formatINR(line.amount, true)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="border-t border-line bg-bg-raised px-3 py-1.5 font-mono text-[0.6rem] text-ink-faint">
        {cost.label} · {cost.boq.length} total BOQ lines (showing top 8)
      </div>
    </div>
  )
}

export function SustainabilityPanel({ sample }: { sample: SampleProjectData }) {
  const summary = useMemo(
    () =>
      buildImpactSummary({
        design: sample.result.design,
        brief: sample.brief,
        cost: sample.cost,
        report: sample.report,
        document: sample.document,
        cityOverride: 'pune',
      }),
    [sample],
  )

  return (
    <div className="flex h-full flex-col overflow-hidden bg-white">
      <div className="flex items-center justify-between border-b border-line bg-[#143d2b] px-4 py-3 text-white">
        <div>
          <div className="font-mono text-[0.6rem] uppercase tracking-[0.16em] text-[#a7f3d0]">
            Social Impact &amp; Sustainability Score
          </div>
          <div className="mt-0.5 text-xs text-white/80">{summary.headline}</div>
        </div>
        <div className="text-right font-display text-3xl leading-none">
          {summary.scores.composite ?? '—'}
          <span className="text-sm text-[#a7f3d0]">/100</span>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-1 gap-2.5 overflow-y-auto p-3 sm:grid-cols-2">
        <div className="rounded border border-line bg-bg-inset/40 p-3 space-y-1">
          <div className="flex items-center gap-1.5 font-mono text-[0.62rem] uppercase text-[#1e40af]">
            <Droplets size={12} /> Water Security
          </div>
          <div className="font-display text-xl text-ink">{summary.kpis.water.demandCoveredPercent}% Covered</div>
          <div className="text-[0.68rem] text-ink-dim">
            Harvest: {(summary.kpis.water.annualHarvestL / 1000).toFixed(1)} kL/yr · Tank Autonomy: {summary.kpis.water.tankAutonomyDisplay}
          </div>
        </div>

        <div className="rounded border border-line bg-bg-inset/40 p-3 space-y-1">
          <div className="flex items-center gap-1.5 font-mono text-[0.62rem] uppercase text-[#b45309]">
            <Sun size={12} /> Climate &amp; Cool Roof
          </div>
          <div className="font-display text-xl text-ink">-{Math.round(summary.kpis.climate.heatCutWatts)} W Peak</div>
          <div className="text-[0.68rem] text-ink-dim">
            Standard {Math.round(summary.kpis.climate.heatIngressStandardW)} W → Cool Roof {Math.round(summary.kpis.climate.heatIngressCoolW)} W
          </div>
        </div>

        <div className="rounded border border-line bg-bg-inset/40 p-3 space-y-1">
          <div className="flex items-center gap-1.5 font-mono text-[0.62rem] uppercase text-ok">
            <Leaf size={12} /> Embodied Carbon
          </div>
          <div className="font-display text-xl text-ink">
            {(summary.affordability.carbonDonut.totalKg / 1000).toFixed(1)} tCO₂e
          </div>
          <div className="text-[0.68rem] text-ink-dim">
            Eco-Swap Potential: -{(summary.affordability.carbonCompare.savingsKg / 1000).toFixed(1)} tCO₂e
          </div>
        </div>

        <div className="rounded border border-line bg-bg-inset/40 p-3 space-y-1">
          <div className="flex items-center gap-1.5 font-mono text-[0.62rem] uppercase text-accent">
            <ShieldCheck size={12} /> Accessibility Route
          </div>
          <div className="inline-flex items-center gap-1.5 font-display text-xl text-ink">
            <CheckCircle2 size={16} className={summary.kpis.accessibility.verdict === 'Pass' ? 'text-ok' : 'text-warn'} />
            {summary.kpis.accessibility.verdict}
          </div>
          <div className="text-[0.68rem] text-ink-dim">{summary.kpis.accessibility.detail}</div>
        </div>
      </div>

      <div className="border-t border-line bg-bg-raised px-3 py-1.5 font-mono text-[0.6rem] text-ink-faint">
        Preliminary Pune Eco-Villa calculation · NBC 2016 / Eco-Niwas / PM Surya Ghar baselines
      </div>
    </div>
  )
}
