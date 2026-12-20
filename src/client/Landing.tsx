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
    <header className={onNight ? 'top' : 'top'}>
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
    <footer className="footer on-night">
      <div className="wrap fgrid">
        <div>
          <Wordmark />
          <p className="muted" style={{ marginTop: 10, maxWidth: '28ch' }}>Lagos, for every rider.</p>
        </div>
        <nav aria-label="Product">
          <h2 className="fh">Product</h2>
          <Link to="/app">Ask Opsis</Link>
          <Link to="/stations/maryland">Station boards</Link>
          <Link to="/report">Report a problem</Link>
        </nav>
        <nav aria-label="About">
          <h2 className="fh">About</h2>
          <a href="https://github.com/ayodejiades/opsis">Code on GitHub</a>
          <Link to="/privacy">Privacy</Link>
          <a href="https://zura.com.ng/hackathon/beta-edition">Zura Hack</a>
        </nav>
      </div>
      <div className="wrap fsmall muted">Map data from OpenStreetMap contributors. Fares from the LAMATA list. Access reports from the press, with sources.</div>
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
          <svg className="route" viewBox="0 0 1200 70" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 40 C150 10 250 60 400 36 S650 10 800 38 S1050 62 1200 30" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round" />
            {[120, 400, 700, 1000].map((x, i) => <circle key={x} cx={x} cy={[28, 36, 24, 46][i]} r="8" fill="var(--lamp)" />)}
          </svg>
        </section>

        <section className="band-lamp" aria-label="At a glance">
          <div className="wrap stats">
            <div><b>13</b><span>stations mapped</span></div>
            <div><b>3</b><span>languages, voice both ways</span></div>
            <div><b>5</b><span>ways to travel covered</span></div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <h2>Built first for the riders Lagos forgets.</h2>
            <div className="tiles">
              {[
                ['Wheelchair users', 'Ramps, lifts, crossings.', 'M12 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm-1 6h2v4h4l2 5h-2l-1.4-3H11v-6Zm-3 3a4 4 0 1 0 5 5h-2a2 2 0 1 1-3-3V13Z'],
                ['Blind riders', 'Spoken answers.', 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM4 20 20 4'],
                ['Deaf riders', 'Plain text, no call.', 'M7 9a5 5 0 1 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0'],
                ['Anyone reading is hard', 'Short words. Big type.', 'M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4V4Zm4 5h6m-6 4h6'],
              ].map(([t, d, path]) => (
                <div className="tile" key={t}>
                  <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section band-primary">
          <div className="wrap two">
            <div>
              <h2>Planners give you the route. Opsis tells you if you can use it.</h2>
            </div>
            <div className="vs">
              <div><h3>Route planners</h3><p>Which bus. How much.</p></div>
              <div className="vs-opsis"><h3>Opsis</h3><p>Can you cross. Is there a ramp. What riders reported.</p></div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap two">
            <div>
              <h2>When it does not know, it says so.</h2>
              <p className="lede2">No guess about a ramp is better than a wrong one.</p>
            </div>
            <div className="card stack" aria-label="Example of a gap">
              <div className="bubble you" lang="en">Ojota to Maryland</div>
              <div className="bubble bot" lang="en"><p>Ojota has no mapped stop in Opsis's data. Opsis cannot tell you how to cross there.</p></div>
              <p><span className="tag-unknown">Not mapped</span></p>
            </div>
          </div>
        </section>

        <section className="section on-night">
          <div className="wrap">
            <h2>Every way to get around.</h2>
            <div className="modes">
              {['BRT', 'Train', 'Ferry', 'Danfo', 'Keke'].map((m) => <span key={m}>{m}</span>)}
            </div>
            <p className="lede2 muted">Stop-level data starts with the Ikorodu BRT line. The rest says what is reported, and what is not known.</p>
          </div>
        </section>

        <section className="section">
          <div className="wrap two">
            <div>
              <h2>Riders map the problems.</h2>
              <p className="lede2">Blocked ramp? Report it. Everyone sees it.</p>
            </div>
            <div className="cta"><Link to="/stations/maryland" className="btn btn-primary">See a station board</Link></div>
          </div>
        </section>

        <section className="band-lamp final">
          <div className="wrap">
            <h2>Ask before you go.</h2>
            <Link to="/app" className="btn btn-primary">Ask Opsis</Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
