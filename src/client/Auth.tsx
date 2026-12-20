import { useState, type FormEvent } from 'react'
import { api } from './api'
import { Footer, Header } from './Landing'
import { navigate } from './router'
import { useApp } from './store'
import { Link } from './ui'
import { LANG_NAMES, LANGS, NEEDS, type Lang, type Need, type Settings } from '../shared/types'

type Me = { user: { name: string; demo: boolean }; settings: Settings }

const NEED_LABEL: Record<Need, { t: string; d: string }> = {
  none: { t: 'No particular need', d: 'Standard answers.' },
  wheelchair: { t: 'I use a wheelchair or have trouble with steps', d: 'Crossing and ramp information first.' },
  blind_low_vision: { t: 'I am blind or have low vision', d: 'Short answers read aloud automatically.' },
  deaf_hoh: { t: 'I am deaf or hard of hearing', d: 'Written answers you can show to the conductor.' },
  low_literacy: { t: 'I find reading hard', d: 'Very short sentences, read aloud.' },
}

export function Auth({ mode }: { mode: 'signin' | 'signup' }) {
  const { auth, dispatchAuth, adopt } = useApp()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [lang, setLang] = useState<Lang>('en')
  const [need, setNeed] = useState<Need | 'private'>('none')
  const [show, setShow] = useState(false)
  const busy = auth.tag === 'signingIn'
  const error = auth.tag === 'error' ? auth.message : null

  const finish = (r: Awaited<ReturnType<typeof api<Me>>>) => {
    if (r.ok) {
      dispatchAuth({ tag: 'success', name: r.data.user.name, demo: r.data.user.demo })
      adopt(r.data)
      navigate('/app')
    } else dispatchAuth({ tag: 'failure', message: r.message })
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    dispatchAuth({ tag: 'submit' })
    finish(
      mode === 'signup'
        ? await api<Me>('/api/auth/signup', 'POST', { name, email, password, lang, need: need === 'private' ? 'none' : need })
        : await api<Me>('/api/auth/signin', 'POST', { email, password }),
    )
  }
  const demo = async () => {
    dispatchAuth({ tag: 'submit' })
    finish(await api<Me>('/api/auth/demo', 'POST'))
  }

  const up = mode === 'signup'
  return (
    <>
      <Header />
      <main id="main" className="auth">
        <div className="narrow">
          <h1>{up ? 'Create your account' : 'Welcome back'}</h1>
          <p className="muted" style={{ marginTop: 8 }}>{up ? 'An account saves your trips and settings, and lets you report problems.' : 'Sign in to see your saved trips and settings.'}</p>
          <form onSubmit={(e) => void submit(e)} noValidate>
            {error ? <p className="error" role="alert">{error}</p> : null}
            {up ? (
              <div className="field">
                <label htmlFor="name">Your name</label>
                <input id="name" className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
            ) : null}
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" className="input" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="pw">
                <input id="password" className="input" type={show ? 'text' : 'password'} autoComplete={up ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="pwhint" required minLength={8} />
                <button type="button" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
              </div>
              {up ? <p id="pwhint" className="hint">At least 8 characters.</p> : <p id="pwhint" className="hint">Password reset is coming. Use the demo account or sign up again.</p>}
            </div>
            {up ? (
              <>
                <fieldset>
                  <legend className="legend">Language</legend>
                  <div className="group">
                    {LANGS.map((l) => (
                      <label key={l} className="radio"><input type="radio" name="lang" checked={lang === l} onChange={() => setLang(l)} />{LANG_NAMES[l]}</label>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="legend">How can Opsis help you travel?</legend>
                  <div className="group">
                    {NEEDS.map((n) => (
                      <label key={n} className="radio"><input type="radio" name="need" checked={need === n} onChange={() => setNeed(n)} /><span>{NEED_LABEL[n].t}<small>{NEED_LABEL[n].d}</small></span></label>
                    ))}
                    <label className="radio"><input type="radio" name="need" checked={need === 'private'} onChange={() => setNeed('private')} />Prefer not to say</label>
                  </div>
                </fieldset>
              </>
            ) : null}
            <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'One moment' : up ? 'Create account' : 'Sign in'}</button>
          </form>
          <p className="divider">or</p>
          <button className="btn btn-quiet" type="button" onClick={() => void demo()} disabled={busy}>Try the demo account</button>
          <p className="divider">{up ? <>Already have an account? <Link to="/signin">Sign in</Link></> : <>New to Opsis? <Link to="/signup">Create an account</Link></>}</p>
          <p className="divider"><Link to="/app">Continue without an account</Link></p>
        </div>
      </main>
      <Footer />
    </>
  )
}
