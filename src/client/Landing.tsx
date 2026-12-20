import { useState } from 'react'
import { answerWithTemplates } from '../shared/answer'
import { LANG_NAMES, LANGS, type Lang } from '../shared/types'
import { Chips, Link, Wordmark } from './ui'
import { api } from './api'
import { navigate } from './router'
import { useApp } from './store'

const EXAMPLES: Record<Lang, string> = {
  en: 'I use a wheelchair. Ikorodu to Maryland',
  pcm: 'I dey use wheelchair. Mile 12 to Ojota',
  yo: 'Ṣé mo lè kọjá òpópónà ní Maryland?',
}

export function Header({ onNight = false }: { onNight?: boolean }) {
  const { auth } = useApp()
  return (
    <header className={`top${onNight ? '' : ''}`}>
      <div className="wrap">
        <Link to="/" className="logo" aria-label="Opsis, home">
          <Wordmark />
        </Link>
        <div className="actions">
          {auth.tag === 'signedIn' ? (
            <Link to="/app" className="btn btn-primary btn-small">Open Opsis</Link>
          ) : (
            <>
              <Link to="/signin" className="btn btn-quiet btn-small">Sign in</Link>
              <Link to="/app" className="btn btn-primary btn-small">Start</Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <p className="muted">Map data from OpenStreetMap contributors. Fares from the LAMATA list.</p>
        <nav aria-label="Footer" className="row2">
          <Link to="/privacy">Privacy</Link>
          <Link to="/stations/maryland">Rider reports</Link>
          <a href="https://github.com/ayodejiades/opsis">Code</a>
        </nav>
      </div>
    </footer>
  )
}

export function Landing() {
  const [lang, setLang] = useState<Lang>('en')
  const { adopt } = useApp()
  const a = answerWithTemplates({ text: EXAMPLES[lang], lang, need: 'wheelchair' })
  const demo = async () => {
    const r = await api<{ user: { name: string; demo: boolean }; settings: never }>('/api/auth/demo', 'POST')
    if (r.ok) adopt(r.data as never)
    navigate('/app')
  }
  return (
    <>
      <Header />
      <main id="main">
        <section className="on-night hero">
          <div className="wrap grid">
            <div>
              <h1>Getting around Lagos should work for disabled riders too.</h1>
              <p className="lede">Opsis tells you where you can get through, from real data. It says so when it has none. Voice and text, in English, Pidgin and Yorùbá.</p>
              <div className="cta">
                <Link to="/app" className="btn btn-lamp">Ask Opsis</Link>
                <button type="button" className="btn btn-quiet" onClick={() => void demo()}>Try the demo</button>
              </div>
            </div>
            <div className="example" aria-label="Example question and answer">
              <div className="seg" role="group" aria-label="Example language">
                {LANGS.map((l) => (
                  <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>{LANG_NAMES[l]}</button>
                ))}
              </div>
              <div className="stack" style={{ marginTop: 16 }}>
                <div className="bubble you" lang={lang === 'pcm' ? 'en' : lang}>{EXAMPLES[lang]}</div>
                <div className="bubble bot" lang={lang === 'pcm' ? 'en' : lang}>
                  {a.text.split('\n').slice(0, 2).map((line, k) => <p key={k}>{line}</p>)}
                </div>
                <Chips chips={a.chips.slice(0, 3)} />
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <h2>Trip planners tell you the bus. Opsis tells you if you can use it.</h2>
            <div className="cards">
              <div className="card"><h3>Other planners</h3><ul className="plain"><li>Route and fare</li><li>English</li><li>A guess when data is missing</li></ul></div>
              <div className="card strong"><h3>Opsis</h3><ul className="plain"><li>Crossings, ramps and lifts, from the map and from riders</li><li>Voice in and out, in Pidgin and Yorùbá</li><li>"I do not know" when it does not</li></ul></div>
            </div>
          </div>
        </section>

        <section className="section" style={{ background: 'var(--sunk)' }}>
          <div className="wrap two">
            <div>
              <h2>Built first for riders who are left out. Useful to everyone.</h2>
              <p className="lede2">Wheelchair users, blind and deaf riders, and people who find reading hard.</p>
            </div>
            <div className="card stack" aria-label="Example of a gap">
              <div className="bubble bot" lang="en"><p>Ojota has no mapped stop in Opsis's data, so Opsis cannot tell you how to cross the road there.</p></div>
              <p><span className="tag-unknown">Not mapped</span></p>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap two">
            <div>
              <h2>Riders map the problems.</h2>
              <p className="lede2">Report a blocked ramp. Every station has a public board.</p>
            </div>
            <div><Link to="/stations/maryland" className="btn btn-quiet">See a station board</Link></div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
