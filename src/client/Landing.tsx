import { useState } from 'react'
import { answerWithTemplates } from '../shared/answer'
import { LANG_NAMES, LANGS, type Lang } from '../shared/types'
import { Chips, Link, Logo } from './ui'
import { api } from './api'
import { navigate } from './router'
import { useApp } from './store'

const EXAMPLES: Record<Lang, string> = {
  en: 'What is the fare from Ikorodu to Maryland?',
  pcm: 'Wetin be fare from Mile 12 to Ojota?',
  yo: 'Owó ọkọ̀ láti Ikorodu sí Maryland?',
}

export function Header({ onNight = false }: { onNight?: boolean }) {
  const { auth } = useApp()
  return (
    <header className={`top${onNight ? '' : ''}`}>
      <div className="wrap">
        <Link to="/" className="logo" aria-label="Opsis, home">
          <Logo /> Opsis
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
        <p className="muted">Station data from an earlier corridor project by Team Discreet. Map data from OpenStreetMap contributors. Fares from the LAMATA list.</p>
        <nav aria-label="Footer" className="row2">
          <Link to="/privacy">Privacy</Link>
          <Link to="/stations/maryland">Rider reports</Link>
          <a href="https://github.com/ayodejiades/opsis">Code on GitHub</a>
        </nav>
      </div>
    </footer>
  )
}

export function Landing() {
  const [lang, setLang] = useState<Lang>('en')
  const { adopt } = useApp()
  const a = answerWithTemplates({ text: EXAMPLES[lang], lang, need: 'none' })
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
              <p className="eyebrow muted">Lagos BRT trip assistant</p>
              <h1>See your trip before you take it.</h1>
              <p className="lede">Ask Opsis in English, Pidgin or Yorùbá, by typing or by voice. It tells you the fare, what the fare costs against the minimum wage, and whether each end of your trip has a safe way across the road.</p>
              <div className="cta">
                <Link to="/app" className="btn btn-lamp">Ask Opsis now</Link>
                <button type="button" className="btn btn-quiet" onClick={() => void demo()}>Try the demo account</button>
              </div>
              <p className="trynote muted">No account needed. Built first for wheelchair users, blind and low-vision riders, deaf and hard-of-hearing riders, and people who cannot read well.</p>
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
                  <p className="lines">{a.text}</p>
                </div>
                <Chips chips={a.chips} />
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap two">
            <div>
              <p className="eyebrow muted">The one rule</p>
              <h2>Opsis never invents a fact.</h2>
              <p className="lede" style={{ marginTop: 16, fontSize: '1.15rem' }}>Every fare, distance and station fact in an answer comes from a list or a map, and the answer says where. When the data has a gap, Opsis tells you so in your own language. It does not fill the gap with a guess.</p>
            </div>
            <div className="card stack" aria-label="Example of a gap">
              <p className="eyebrow muted">Ask about Ojota</p>
              <div className="bubble bot" lang="en">
                <p>{answerWithTemplates({ text: 'Ojota to Maryland', lang: 'en', need: 'none' }).text.split('. ').slice(0, 2).join('. ')}.</p>
              </div>
              <p><span className="tag-unknown">Not mapped</span> Ojota has no stop in the map snapshot, so Opsis says so.</p>
              <p className="muted">Fares: LAMATA list, 2 March 2026. Distances: OpenStreetMap, 13 December 2026, in a straight line.</p>
            </div>
          </div>
        </section>

        <section className="section" style={{ background: 'var(--sunk)' }}>
          <div className="wrap">
            <h2>Built first for riders who are left out.</h2>
            <div className="cards">
              <div className="card"><h3>Wheelchair users</h3><p>Crossing information comes first. Opsis says plainly that it has no ramp data, so you do not plan around a ramp that may not exist.</p></div>
              <div className="card"><h3>Blind and low-vision riders</h3><p>Answers are read aloud, in short sentences with no references to what things look like. Voice input and large text are built in.</p></div>
              <div className="card"><h3>Deaf and hard-of-hearing riders</h3><p>Every spoken answer is also on the screen, and you can show it to the conductor.</p></div>
              <div className="card"><h3>People who cannot read well</h3><p>Very short sentences, a big microphone button and answers read aloud in Pidgin or Yorùbá.</p></div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap two">
            <div>
              <h2>Tell riders where the road is unsafe.</h2>
              <p className="lede" style={{ marginTop: 16, fontSize: '1.15rem' }}>Signed-in riders can report a missing ramp, a broken lift or an unsafe crossing. Each station has a public board with counts for the last 30 days, marked as reported by riders and not verified.</p>
            </div>
            <div className="stack">
              <Link to="/stations/maryland" className="btn btn-quiet">See the Maryland board</Link>
              <p className="muted">Opsis means sight. It helps you see your trip before you take it.</p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
