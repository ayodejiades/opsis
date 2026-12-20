import { useState } from 'react'
import { KINDS, type Report } from '../lib/reports'
import { station, stations } from '../lib/transit'
import { Button, Card, Field, field } from './ui'

export function Reports({ reports, onChange }: { reports: Report[]; onChange: (next: Report[]) => boolean }) {
  const [at, setAt] = useState('maryland')
  const [kind, setKind] = useState<Report['kind']>(KINDS[0])
  const [status, setStatus] = useState('')

  const add = () => {
    const kept = onChange([{ station: at, kind, date: new Date().toISOString().slice(0, 10) }, ...reports])
    setStatus(kept ? 'Saved on this phone.' : 'This browser blocked saving. The report lasts until you close the page.')
  }
  const share = reports.map((r) => `${r.date} ${station(r.station)?.name ?? r.station}: ${r.kind}`).join('\n')

  return (
    <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
      <Card className="space-y-4">
        <h2 className="text-2xl">Report a problem at a station</h2>
        <Field label="Station">
          <select className={field} value={at} onChange={(e) => setAt(e.target.value)}>
            {stations.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Problem">
          <select className={field} value={kind} onChange={(e) => setKind(e.target.value as Report['kind'])}>
            {KINDS.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </Field>
        <Button look="gold" onClick={add}>Save report</Button>
        <p aria-live="polite" className="text-muted">{status}</p>
      </Card>
      <Card className="space-y-3">
        <h2 className="text-2xl">Reports on this phone</h2>
        {reports.length === 0 ? (
          <p className="text-muted">No reports yet. Reports stay on this phone until you choose to send them.</p>
        ) : (
          <>
            <ul>
              {reports.map((r, i) => (
                <li key={i} className="border-b border-line py-2">
                  <strong>{station(r.station)?.name ?? r.station}</strong>: {r.kind} <span className="text-muted">{r.date}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3">
              <a className="inline-flex min-h-12 items-center font-semibold text-link underline underline-offset-4" href={`sms:?&body=${encodeURIComponent(share)}`}>
                Send by text message
              </a>
              <Button onClick={() => confirm('Delete every report on this phone?') && onChange([])}>Delete all</Button>
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
