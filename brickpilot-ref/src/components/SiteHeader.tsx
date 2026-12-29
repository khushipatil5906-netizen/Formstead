import { translate as translateUi, useLanguage } from '@/lib/i18n/index.ts'
import { Link } from 'react-router-dom'
import { LanguageSelector } from './LanguageSelector.tsx'
import { useIntro } from '@/state/intro.ts'

const NAV = [
  { label: 'Overview', href: '#overview' },
  { label: 'Examples', href: '#examples' },
  { label: 'Capabilities', href: '#capabilities' },
  { label: 'Workflow', href: '#workflow' },
  { label: 'FAQ', href: '#faq' },
]

export function SiteHeader({ variant: _variant }: { variant: 'marketing' | 'workspace' }) {
  useLanguage((s) => s.language)
  const replayIntro = useIntro((s) => s.replayIntro)

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg-raised/95 backdrop-blur-sm">
      <div className="mx-auto flex min-h-16 max-w-[1400px] flex-wrap items-center gap-x-4 gap-y-2 px-6 py-2 md:px-10">
        <Link
          to="/"
          onClick={() => {
            window.scrollTo({ top: 0 })
            replayIntro()
          }}
          className="flex items-baseline gap-3"
        >
          <span className="font-display text-2xl leading-none text-accent">{translateUi('Formstead')}</span>
          <span className="label hidden md:inline">{translateUi('Residential Concept Studio')}</span>
        </Link>

        <nav className="hidden flex-1 items-center justify-center gap-8 lg:flex">
          {NAV.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="font-mono text-[0.7rem] font-medium uppercase tracking-[0.14em] text-ink-dim transition-colors hover:text-accent"
            >
              {translateUi(item.label)}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <LanguageSelector />
        </div>
      </div>
    </header>
  )
}
