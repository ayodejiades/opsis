import { useEffect, useState } from 'react'
import { Landing } from './components/Landing'
import { Plan } from './components/Plan'
import { Reports } from './components/Reports'
import { Stations } from './components/Stations'
import { TextMode } from './components/TextMode'
import { Button } from './components/ui'
import { load, save, type Report } from './lib/reports'

const TABS = { plan: 'Plan a trip', stations: 'Station safety', report: 'Report', text: 'Text message' } as const
type Tab = keyof typeof TABS
const fromHash = (): Tab | null => (location.hash.slice(1) in TABS ? (location.hash.slice(1) as Tab) : null)

export function App() {
  const [tab, setTab] = useState(fromHash)
  const [reports, setReports] = useState<Report[]>(load)
  const [large, setLarge] = useState(false)
  const [contrast, setContrast] = useState(false)

  useEffect(() => {
    const move = () => {
      setTab(fromHash())
      scrollTo(0, 0)
    }
    addEventListener('hashchange', move)
    return () => removeEventListener('hashchange', move)
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('large', large)
    document.documentElement.classList.toggle('contrast', contrast)
  }, [large, contrast])

  const change = (next: Report[]) => {
    setReports(next)
    return save(next)
  }

  if (!tab) return <Landing />

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only" onClick={(e) => (e.preventDefault(), document.getElementById('main')?.focus())}>
        Skip to content
      </a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <a href="#" className="flex items-center gap-2 text-2xl font-black text-primary">
            <img src="/icon.svg" alt="" className="size-9" /> SafeStep Lagos
          </a>
          <div className="flex gap-2">
            <Button aria-pressed={large} onClick={() => setLarge(!large)}>{large ? 'Normal text' : 'Larger text'}</Button>
            <Button aria-pressed={contrast} onClick={() => setContrast(!contrast)}>{contrast ? 'Normal colour' : 'High contrast'}</Button>
          </div>
        </div>
        <nav aria-label="Sections" className="mx-auto flex max-w-5xl flex-wrap gap-x-1 px-2">
          {(Object.keys(TABS) as Tab[]).map((t) => (
            <a
              key={t}
              href={`#${t}`}
              aria-current={tab === t ? 'page' : undefined}
              className={`flex min-h-12 items-center border-b-4 px-2 text-sm font-semibold sm:px-3 sm:text-base ${tab === t ? 'border-gold text-primary' : 'border-transparent text-muted hover:text-primary'}`}
            >
              {TABS[t]}
            </a>
          ))}
        </nav>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-6">
        <h1 className="mb-5 max-w-2xl text-2xl sm:text-4xl">Know your fare and your crossing before you leave home.</h1>
        {tab === 'plan' && <Plan reports={reports} />}
        {tab === 'stations' && <Stations />}
        {tab === 'report' && <Reports reports={reports} onChange={change} />}
        {tab === 'text' && <TextMode reports={reports} />}
      </main>
      <footer className="mx-auto max-w-5xl px-4 pb-10 text-muted">
        <p>
          Ikorodu Road BRT corridor. Fares: LAMATA list effective 2 March 2026. Map data © OpenStreetMap contributors, ODbL. Check conditions at the
          station before you rely on them.
        </p>
      </footer>
    </>
  )
}
