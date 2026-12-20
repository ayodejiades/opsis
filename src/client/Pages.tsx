import { useEffect, useReducer, useState } from 'react'
import { api } from './api'
import { emptyReport, reportTransition } from './machines'
import { Footer, Header } from './Landing'
import { navigate } from './router'
import { useApp } from './store'
import { Chips, Link, Logo } from './ui'
import { answerWithTemplates } from '../shared/answer'
import { stations, station } from '../shared/transit'
import { LANG_NAMES, LANGS, NEEDS, REPORT_KINDS, REPORT_LABELS, type Need, type ReportKind } from '../shared/types'
import { listen, stopSpeaking, toWav } from './voice'

function NeedSignIn({ what }: { what: string }) {
  return (
    <div className="card empty">
      <h2>Sign in to {what}</h2>
      <p className="muted" style={{ margin: '8px 0 18px' }}>It takes under a minute, or use the demo account.</p>
      <div className="row2" style={{ justifyContent: 'center' }}>
        <Link to="/signin" className="btn btn-primary">Sign in</Link>
        <Link to="/signup" className="btn btn-quiet">Create an account</Link>
      </div>
    </div>
  )
}

type Trip = { id: string; from: string; to: string; fromName: string; toName: string; fare: number | null; wagePercent: number | null; fromAccess: string; toAccess: string }
const ACCESS: Record<string, string> = { near: 'footbridge mapped nearby', far: 'nearest footbridge is far', unknown: 'no map data' }

export function Trips() {
  const { auth, toast } = useApp()
  const [trips, setTrips] = useState<Trip[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (auth.tag !== 'signedIn') return
    void api<{ trips: Trip[] }>('/api/trips').then((r) => (r.ok ? setTrips(r.data.trips) : setError(r.message)))
  }, [auth.tag])
  if (auth.tag !== 'signedIn') return <NeedSignIn what="see your saved trips" />
  const ask = (t: Trip) => {
    sessionStorage.setItem('opsis.ask', `${t.fromName} to ${t.toName}`)
    navigate('/app')
  }
  const remove = async (id: string) => {
    const r = await api('/api/trips/' + id, 'DELETE')
    if (r.ok) setTrips((x) => (x ?? []).filter((t) => t.id !== id))
    else toast(r.message)
  }
  return (
    <div className="page"><div className="narrow">
      <h1>Saved trips</h1>
      {error ? <p className="error" role="alert">{error}</p> : null}
      {trips === null && !error ? <p role="status">Loading your trips.</p> : null}
      {trips?.length === 0 ? <div className="card empty"><p>You have no saved trips yet. Ask Opsis about a trip, then choose Save this trip.</p><Link to="/app" className="btn btn-primary" style={{ marginTop: 16 }}>Ask Opsis</Link></div> : null}
      <ul className="list">
        {trips?.map((t) => (
          <li key={t.id} className="card trip">
            <h2>{t.fromName} to {t.toName}</h2>
            <p>{t.fare === null ? 'No listed fare for this pair.' : `Fare ₦${t.fare}, ${t.wagePercent}% of the minimum wage for a daily return trip.`}</p>
            <p className="muted">{t.fromName}: {ACCESS[t.fromAccess]}. {t.toName}: {ACCESS[t.toAccess]}.</p>
            <div className="row2">
              <button className="btn btn-primary btn-small" type="button" onClick={() => ask(t)}>Ask again</button>
              <button className="btn btn-danger btn-small" type="button" onClick={() => void remove(t.id)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div></div>
  )
}

export function Report() {
  const { auth, settings } = useApp()
  const [s, dispatch] = useReducer(reportTransition, emptyReport)
  const [mic, setMic] = useState<'idle' | 'listening' | 'busy'>('idle')
  const [micError, setMicError] = useState<string | null>(null)
  if (auth.tag !== 'signedIn') return <NeedSignIn what="report a problem" />
  const editing = s.tag === 'editing' ? s : s.tag === 'failed' ? { station: s.station, kind: s.kind, note: s.note } : null
  const submit = async () => {
    dispatch({ tag: 'submit' })
    if (s.tag !== 'editing' && s.tag !== 'failed') return
    const st = s.station
    const kind = s.kind
    if (!st || !kind) return
    const r = await api('/api/reports', 'POST', { station: st, kind, note: s.note })
    dispatch(r.ok ? { tag: 'accepted' } : { tag: 'rejected', message: r.message })
  }
  const dictate = async () => {
    setMicError(null)
    if (mic === 'listening') return
    setMic('listening')
    const l = await listen(settings.lang, (e) => {
      if (e.tag === 'text') {
        dispatch({ tag: 'setNote', note: `${s.tag === 'editing' ? s.note : ''} ${e.text}`.trim() })
        setMic('idle')
      } else if (e.tag === 'recorded') {
        setMic('busy')
        void toWav(e.blob).then((w) => fetch(`/api/transcribe?lang=${settings.lang}`, { method: 'POST', body: w })).then((r) => r.json()).then((b: { text?: string }) => {
          if (b.text) dispatch({ tag: 'setNote', note: `${s.tag === 'editing' ? s.note : ''} ${b.text}`.trim() })
          else setMicError('Opsis could not transcribe that. Type your note instead.')
          setMic('idle')
        }).catch(() => { setMicError('Opsis could not transcribe that. Type your note instead.'); setMic('idle') })
      } else {
        setMicError(e.tag === 'denied' ? 'The microphone is blocked. Allow it in your browser settings, or type your note.' : e.message)
        setMic('idle')
      }
    })
    window.setTimeout(() => l.stop(), 12000)
  }
  if (s.tag === 'sent') {
    return (
      <div className="page"><div className="narrow card empty" role="status">
        <h1>Thank you</h1>
        <p>Your report for {station(s.station)?.name} is saved. It shows on the public board as reported by riders, not verified.</p>
        <div className="row2" style={{ justifyContent: 'center', marginTop: 18 }}>
          <Link to={`/stations/${s.station}`} className="btn btn-primary">See the board</Link>
          <button type="button" className="btn btn-quiet" onClick={() => dispatch({ tag: 'another' })}>Report another</button>
        </div>
      </div></div>
    )
  }
  const busy = s.tag === 'submitting'
  const v = editing ?? { station: s.tag === 'submitting' ? s.station : null, kind: s.tag === 'submitting' ? s.kind : null, note: s.tag === 'submitting' ? s.note : '' }
  return (
    <div className="page"><div className="narrow">
      <h1>Report a problem</h1>
      <p className="muted">Reports show on the station's public board as reported by riders, not verified. Your name is never shown.</p>
      {s.tag === 'failed' ? <p className="error" role="alert">{s.message}</p> : null}
      <form onSubmit={(e) => { e.preventDefault(); void submit() }}>
        <div className="field">
          <label htmlFor="st">Station</label>
          <select id="st" className="input" value={v.station ?? ''} onChange={(e) => dispatch({ tag: 'setStation', station: e.target.value })} required>
            <option value="" disabled>Choose a station</option>
            {stations.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </div>
        <fieldset>
          <legend className="legend">What is the problem?</legend>
          <div className="group">
            {REPORT_KINDS.map((k) => (
              <label key={k} className="radio"><input type="radio" name="kind" checked={v.kind === k} onChange={() => dispatch({ tag: 'setKind', kind: k as ReportKind })} />{REPORT_LABELS[k]}</label>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <label htmlFor="note">Note (optional)</label>
          <textarea id="note" className="input" value={v.note} maxLength={300} onChange={(e) => dispatch({ tag: 'setNote', note: e.target.value })} />
          <div className="row2">
            <button type="button" className="btn btn-quiet btn-small" onClick={() => void dictate()} disabled={mic !== 'idle'}>{mic === 'listening' ? 'Listening' : mic === 'busy' ? 'Transcribing' : 'Speak your note'}</button>
          </div>
          {micError ? <p className="error" role="alert">{micError}</p> : null}
        </div>
        <button className="btn btn-primary" type="submit" style={{ width: '100%', marginTop: 20 }} disabled={busy || !v.station || !v.kind}>{busy ? 'Sending' : 'Send report'}</button>
      </form>
    </div></div>
  )
}

export function Settings() {
  const { settings, setSettings, auth, dispatchAuth, toast } = useApp()
  const [confirm, setConfirm] = useState(false)
  const label: Record<Need, string> = { none: 'No particular need', wheelchair: 'Wheelchair or steps', blind_low_vision: 'Blind or low vision', deaf_hoh: 'Deaf or hard of hearing', low_literacy: 'Finding reading hard' }
  const out = async () => {
    await api('/api/auth/signout', 'POST')
    dispatchAuth({ tag: 'signOut' })
    stopSpeaking()
    navigate('/')
  }
  const del = async () => {
    const r = await api('/api/account', 'DELETE')
    if (r.ok) {
      dispatchAuth({ tag: 'signOut' })
      toast('Your account and its data are deleted.')
      navigate('/')
    } else toast(r.message)
  }
  return (
    <div className="page"><div className="narrow">
      <h1>Settings</h1>
      {auth.tag !== 'signedIn' ? <p className="notice">You are not signed in. These settings are saved on this phone only.</p> : null}
      <fieldset><legend className="legend">Language</legend><div className="group">{LANGS.map((l) => <label key={l} className="radio"><input type="radio" name="l" checked={settings.lang === l} onChange={() => setSettings({ lang: l })} />{LANG_NAMES[l]}</label>)}</div></fieldset>
      <fieldset><legend className="legend">How Opsis should help</legend><div className="group">{NEEDS.map((n) => <label key={n} className="radio"><input type="radio" name="n" checked={settings.need === n} onChange={() => setSettings({ need: n })} />{label[n]}</label>)}</div></fieldset>
      <fieldset><legend className="legend">Text size</legend><div className="group">{(['Normal', 'Large', 'Largest'] as const).map((t, i) => <label key={t} className="radio"><input type="radio" name="t" checked={settings.textSize === i} onChange={() => setSettings({ textSize: i as 0 | 1 | 2 })} />{t}</label>)}</div></fieldset>
      <fieldset><legend className="legend">Display and sound</legend><div className="group">
        <label className="radio"><input type="checkbox" checked={settings.contrast} onChange={(e) => setSettings({ contrast: e.target.checked })} />High contrast</label>
        <label className="radio"><input type="checkbox" checked={settings.reduceMotion} onChange={(e) => setSettings({ reduceMotion: e.target.checked })} />Reduce motion</label>
        <label className="radio"><input type="checkbox" checked={settings.autoplay} onChange={(e) => setSettings({ autoplay: e.target.checked })} /><span>Read answers aloud automatically<small>Always on for blind, low-vision and low-literacy settings.</small></span></label>
      </div></fieldset>
      <div className="field"><label htmlFor="rate">Voice speed: {settings.voiceRate.toFixed(1)}x</label><input id="rate" type="range" min={0.6} max={1.5} step={0.1} value={settings.voiceRate} onChange={(e) => setSettings({ voiceRate: Number(e.target.value) })} style={{ minHeight: 48 }} /></div>
      <hr />
      {auth.tag === 'signedIn' ? (
        <div className="stack">
          <p>Signed in as {auth.name}.</p>
          <button type="button" className="btn btn-quiet" onClick={() => void out()}>Sign out</button>
          {!auth.demo ? (confirm ? (
            <div className="error"><p>This deletes your account, saved trips and reports. It cannot be undone.</p><div className="row2" style={{ marginTop: 10 }}><button type="button" className="btn btn-danger" onClick={() => void del()}>Delete everything</button><button type="button" className="btn btn-quiet" onClick={() => setConfirm(false)}>Keep my account</button></div></div>
          ) : <button type="button" className="btn btn-danger" onClick={() => setConfirm(true)}>Delete my account</button>) : <p className="muted">The demo account is shared, so it cannot be deleted.</p>}
        </div>
      ) : <div className="row2"><Link to="/signin" className="btn btn-primary">Sign in</Link><Link to="/signup" className="btn btn-quiet">Create an account</Link></div>}
      <p className="muted" style={{ marginTop: 20 }}><Link to="/privacy">Privacy: what Opsis stores</Link></p>
    </div></div>
  )
}

type Board = { name: string; counts: Record<ReportKind, number>; total: number }
export function BoardPage({ id }: { id: string }) {
  const [b, setB] = useState<Board | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setB(null)
    void api<Board>(`/api/stations/${id}/board`).then((r) => (r.ok ? setB(r.data) : setError(r.message)))
  }, [id])
  const s = station(id)
  const info = s ? answerWithTemplates({ text: s.name, lang: 'en', need: 'none' }) : null
  const max = b ? Math.max(1, ...Object.values(b.counts)) : 1
  return (
    <>
      <Header />
      <main id="main" className="page"><div className="narrow">
        <h1>{s?.name} station</h1>
        <p className="muted">Problems reported by riders in the last 30 days. Reported by riders, not verified.</p>
        {error ? <p className="error" role="alert">{error}</p> : null}
        {b ? (
          <div className="card" style={{ marginTop: 18 }}>
            <p><b>{b.total}</b> {b.total === 1 ? 'report' : 'reports'}</p>
            <ul>
              {REPORT_KINDS.map((k) => (
                <li key={k} className="bar"><span>{REPORT_LABELS[k]}</span><b>{b.counts[k]}</b><div className="meter" aria-hidden="true"><div style={{ width: `${(b.counts[k] / max) * 100}%` }} /></div></li>
              ))}
            </ul>
          </div>
        ) : !error ? <p role="status">Loading.</p> : null}
        <h2 style={{ marginTop: 28, fontSize: '1.3rem' }}>What the map data says</h2>
        {info ? <div className="card stack" style={{ marginTop: 10 }}><p className="lines">{info.text.split('\n')[0]}</p><Chips chips={info.chips} /></div> : null}
        <div className="row2" style={{ marginTop: 20 }}>
          <Link to="/app/report" className="btn btn-primary">Report a problem</Link>
          <Link to="/app" className="btn btn-quiet">Ask Opsis</Link>
        </div>
      </div></main>
      <Footer />
    </>
  )
}

export function Privacy() {
  return (
    <>
      <Header />
      <main id="main" className="page"><div className="narrow prose">
        <h1>Privacy</h1>
        <p>Opsis stores as little as it can. This page says what, and why.</p>
        <h2>What we store</h2>
        <ul>
          <li>If you make an account: your name, email address, a salted hash of your password (never the password itself), and your settings.</li>
          <li>Trips you choose to save, and problem reports you send.</li>
          <li>A counter used to limit how many questions one person can ask in ten minutes. It holds no question text.</li>
        </ul>
        <h2>What we do not store</h2>
        <ul>
          <li>The text or voice of your questions. They are answered and not kept, unless you save a trip.</li>
          <li>Your location. There are no analytics or advertising trackers.</li>
        </ul>
        <h2>Who sees what</h2>
        <p>Report counts on a station board are public and carry no personal data. When you ask a question, its text goes to an AI model service (OpenRouter) so it can be phrased in your language, together with facts from our data. It is not sent with your name or email.</p>
        <h2>Your rights</h2>
        <p>Under the Nigeria Data Protection Act 2023 you can ask to see and delete your data. In Settings, Delete my account removes your account, trips, reports and sessions from our database at once.</p>
        <p style={{ marginTop: 20 }}><Link to="/app/settings" className="btn btn-quiet">Open settings</Link></p>
      </div></main>
      <Footer />
    </>
  )
}

export function NotFound() {
  return (
    <>
      <Header />
      <main id="main" className="page"><div className="narrow card empty">
        <div style={{ display: 'grid', placeItems: 'center', marginBottom: 12 }}><Logo size={56} /></div>
        <h1>This page is not on the map</h1>
        <p className="muted" style={{ margin: '8px 0 18px' }}>The link may be old or mistyped.</p>
        <Link to="/" className="btn btn-primary">Go to the start</Link>
      </div></main>
    </>
  )
}
