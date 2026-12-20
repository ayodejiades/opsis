import { useEffect, useState } from 'react'
import { guide, type Need } from '../lib/guide'
import type { Report } from '../lib/reports'
import { access, fare, station, stations, wageShare } from '../lib/transit'
import { Button, Card, Field, field } from './ui'

export function Plan({ reports }: { reports: Report[] }) {
  const [from, setFrom] = useState('ikorodu')
  const [to, setTo] = useState('tbs')
  const [speaking, setSpeaking] = useState(false)
  const [need, setNeed] = useState<Need>('none')
  const lines = guide(from, to, reports, need)
  const same = from === to
  const price = same ? null : fare(from, to)
  const canSpeak = 'speechSynthesis' in window

  const stop = () => {
    if (canSpeak) speechSynthesis.cancel()
    setSpeaking(false)
  }
  useEffect(() => stop, [from, to, need])

  const speak = () => {
    if (speaking) return stop()
    const words = new SpeechSynthesisUtterance(lines.join(' '))
    words.onend = words.onerror = () => setSpeaking(false)
    speechSynthesis.cancel()
    speechSynthesis.speak(words)
    setSpeaking(true)
  }

  const options = stations.map((s) => (
    <option key={s.id} value={s.id}>
      {s.name}
    </option>
  ))

  return (
    <div className="grid gap-5 lg:grid-cols-[2fr_3fr] lg:items-start">
      <Card className="space-y-4">
        <h2 className="text-2xl">Where are you going?</h2>
        <Field label="From">
          <select className={field} value={from} onChange={(e) => setFrom(e.target.value)}>
            {options}
          </select>
        </Field>
        <Field label="To">
          <select className={field} value={to} onChange={(e) => setTo(e.target.value)}>
            {options}
          </select>
        </Field>
        <Field label="Travel need">
          <select className={field} value={need} onChange={(e) => setNeed(e.target.value as Need)}>
            <option value="none">None</option>
            <option value="wheelchair">Wheelchair, or cannot use stairs</option>
            <option value="sight">Blind or low vision</option>
          </select>
        </Field>
        <Button onClick={() => (setFrom(to), setTo(from))} className="w-full">
          Swap start and end
        </Button>
      </Card>

      <Card className="space-y-4">
        <div aria-live="polite" className="space-y-4">
          {!same && (
            <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2 border-b border-line pb-4">
              <p className="font-heading text-5xl font-semibold text-primary">{price === null ? 'Fare not listed' : `₦${price}`}</p>
              {price !== null && <p className="text-muted">{wageShare(price)}% of the minimum wage for a month of daily returns</p>}
            </div>
          )}
          <ul className="space-y-3">
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {!same &&
            [station(from)!, station(to)!].some((s) => access(s) === 'far') && (
              <p className="rounded-control border-l-4 border-warm bg-sunk p-3 font-semibold">
                Crossing warning. Ask someone to help you cross, or choose your side of the road before you board.
              </p>
            )}
        </div>
        {canSpeak && (
          <Button look="gold" onClick={speak} className="w-full sm:w-auto">
            {speaking ? 'Stop reading' : 'Read this aloud'}
          </Button>
        )}
      </Card>
    </div>
  )
}
