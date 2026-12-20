import { useCallback, useEffect, useReducer, useRef, useState, type FormEvent } from 'react'
import { api } from './api'
import { turnTransition, type TurnState } from './machines'
import { useApp, type Message } from './store'
import { Chips, Icon, Link } from './ui'
import { listen, loadYoruba, speak, stopSpeaking, toWav, useVoiceModel, type Listener } from './voice'
import { answerWithTemplates } from '../shared/answer'
import { LANG_NAMES, LANGS, type Answer, type Lang } from '../shared/types'

const STARTERS: { text: string; lang: Lang }[] = [
  { text: 'Ikorodu to Maryland', lang: 'en' },
  { text: 'Wetin be fare from Mile 12 to Ojota?', lang: 'pcm' },
  { text: 'Owó ọkọ̀ láti Ikorodu sí TBS', lang: 'yo' },
]

const STATUS: Record<TurnState['tag'], string> = {
  idle: '',
  listening: 'Listening. Tap the microphone when you finish.',
  transcribing: 'Turning your voice into text.',
  confirmingTranscript: 'Check what Opsis heard, then send it.',
  thinking: 'Opsis is checking the data.',
  speaking: 'Reading the answer aloud.',
  error: '',
}

let nextId = 1

export function Assistant() {
  const { settings, setSettings, net, auth, messages, setMessages, toast } = useApp()
  const [turn, dispatch] = useReducer(turnTransition, { tag: 'idle' } as TurnState)
  const [draft, setDraft] = useState('')
  const [denied, setDenied] = useState(false)
  const listener = useRef<Listener | null>(null)
  const viaVoice = useRef(false)
  const lastRef = useRef<HTMLDivElement | null>(null)
  const confirmRef = useRef<HTMLTextAreaElement | null>(null)
  const voice = useVoiceModel()
  const [yoFailed, setYoFailed] = useState(false)
  const offline = net.tag === 'offline'
  const autoplay = settings.autoplay || settings.need === 'blind_low_vision' || settings.need === 'low_literacy'

  const play = useCallback(
    async (a: Answer, index: number) => {
      dispatch({ tag: 'speak', index })
      setYoFailed(false)
      const ok = await speak(a.text, a.lang, settings.voiceRate)
      if (!ok) setYoFailed(true)
      dispatch({ tag: 'speechEnded' })
    },
    [settings.voiceRate],
  )

  const send = useCallback(
    async (text: string, pick?: { origin?: string; destination?: string }, shown = true) => {
      const clean = text.trim()
      if (!clean) return
      stopSpeaking()
      dispatch({ tag: 'send', text: clean })
      setDraft('')
      if (shown) setMessages((m) => [...m, { id: nextId++, role: 'you', text: clean }])
      let answer: Answer
      const local = () => answerWithTemplates({ text: clean, lang: settings.lang, need: settings.need, pick })
      if (offline) answer = local()
      else {
        const r = await api<Answer>('/api/ask', 'POST', { text: clean, lang: settings.lang, need: settings.need, pick })
        if (r.ok) answer = r.data
        else if (r.network) answer = local()
        else {
          dispatch({ tag: 'fail', message: r.message })
          return
        }
      }
      const index = messages.length + 2
      setMessages((m) => [...m, { id: nextId++, role: 'bot', text: answer.text, answer }])
      dispatch({ tag: 'answered', answer, autoplay, index })
      if (autoplay) void play(answer, index).catch(() => dispatch({ tag: 'speechEnded' }))
    },
    [autoplay, messages.length, offline, play, setMessages, settings.lang, settings.need],
  )

  useEffect(() => () => { stopSpeaking(); listener.current?.stop() }, [])

  const sendRef = useRef(send)
  sendRef.current = send
  useEffect(() => {
    const pending = sessionStorage.getItem('opsis.ask')
    if (pending) {
      sessionStorage.removeItem('opsis.ask')
      void sendRef.current(pending)
    }
  }, [])

  useEffect(() => {
    const last = messages[messages.length - 1]
    if (last?.role !== 'bot' || !lastRef.current) return
    // Show the start of the new answer. Move focus to it only when the rider used voice.
    lastRef.current.scrollIntoView({ block: 'start', behavior: settings.reduceMotion ? 'auto' : 'smooth' })
    if (viaVoice.current) {
      lastRef.current.focus({ preventScroll: true })
      viaVoice.current = false
    }
  }, [messages, settings.reduceMotion])

  useEffect(() => {
    if (turn.tag === 'confirmingTranscript') confirmRef.current?.focus()
  }, [turn.tag])

  const mic = async () => {
    if (turn.tag === 'listening') {
      listener.current?.stop()
      return
    }
    if (turn.tag === 'speaking') stopSpeaking()
    setDenied(false)
    viaVoice.current = true
    dispatch({ tag: 'startListening' })
    listener.current = await listen(settings.lang, (e) => {
      if (e.tag === 'text') {
        setDraft(e.text)
        dispatch({ tag: 'heard', text: e.text })
      } else if (e.tag === 'recorded') {
        dispatch({ tag: 'needsTranscription' })
        void (async () => {
          try {
            const wav = await toWav(e.blob)
            const res = await fetch(`/api/transcribe?lang=${settings.lang}`, { method: 'POST', body: wav })
            const body = (await res.json()) as { text?: string; error?: string }
            if (res.ok && body.text) {
              setDraft(body.text)
              dispatch({ tag: 'transcript', text: body.text })
            } else dispatch({ tag: 'fail', message: body.error ?? 'Opsis could not transcribe that. Type your question instead.' })
          } catch {
            dispatch({ tag: 'fail', message: 'Opsis could not transcribe that. Type your question instead.' })
          }
        })()
      } else if (e.tag === 'denied') {
        setDenied(true)
        dispatch({ tag: 'fail', message: 'The microphone is blocked.' })
      } else dispatch({ tag: 'fail', message: e.message })
    })
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void send(draft)
  }

  const answered = (m: Message, i: number) => {
    const a = m.answer!
    const last = i === messages.length - 1
    return (
      <div key={m.id} className="msg" ref={last ? lastRef : undefined} tabIndex={last ? -1 : undefined}>
        <div className={`bubble bot${a.emergency ? '' : ''}`} lang={a.lang === 'pcm' ? 'en' : a.lang}>
          {a.text.split('\n').map((l, k) => (
            <p key={k} className={a.emergency && k === 0 ? 'warnbar' : undefined} style={a.emergency && k === 0 ? { marginBottom: 8 } : undefined}>{l}</p>
          ))}
        </div>
        {a.clarify ? (
          <div className="options" role="group" aria-label="Choose a station">
            {a.clarify.options.map((o) => (
              <button key={o.id} type="button" className="btn btn-quiet btn-small" onClick={() => void send(`${o.name}`, a.clarify!.slot === 'origin' ? { origin: o.id, destination: a.clarify!.other ?? undefined } : { destination: o.id, origin: a.clarify!.other ?? undefined }, true)}>
                {o.name}
              </button>
            ))}
          </div>
        ) : null}
        <Chips chips={a.chips} />
        <div className="tools">
          <button type="button" className="btn btn-quiet btn-small" onClick={() => (turn.tag === 'speaking' && turn.answerIndex === i ? (stopSpeaking(), dispatch({ tag: 'speechEnded' })) : void play(a, i))}>
            <Icon name={turn.tag === 'speaking' && turn.answerIndex === i ? 'stop' : 'speaker'} />
            {turn.tag === 'speaking' && turn.answerIndex === i ? 'Stop' : 'Read aloud'}
          </button>
          {a.trip ? (
            auth.tag === 'signedIn' ? (
              <button type="button" className="btn btn-quiet btn-small" onClick={() => void api('/api/trips', 'POST', a.trip).then((r) => toast(r.ok ? 'Trip saved' : r.message))}>
                <Icon name="save" /> Save this trip
              </button>
            ) : (
              <Link to="/signin" className="btn btn-quiet btn-small">Sign in to save this trip</Link>
            )
          ) : null}
        </div>
      </div>
    )
  }

  const yoLoading = voice.tag === 'downloading'
  return (
    <div className="shell">
      <div className="wrap" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {offline ? <p className="warnbar" role="status" style={{ marginTop: 12 }}>You are offline. Opsis can still answer fare and crossing questions from the data saved on this phone.</p> : null}
        <div className="seg" role="group" aria-label="Language" style={{ marginTop: 14 }}>
          {LANGS.map((l) => (
            <button key={l} type="button" aria-pressed={settings.lang === l} onClick={() => setSettings({ lang: l })}>{LANG_NAMES[l]}</button>
          ))}
        </div>
        <div className="thread" role="log" aria-live="polite" aria-label="Conversation">
          {messages.length === 0 ? (
            <div className="starter">
              <h1>Where are you going?</h1>
              <p className="muted">Ask in English, Pidgin or Yorùbá. Type, or tap the microphone.</p>
              <div className="starters">
                {STARTERS.map((s) => (
                  <button key={s.text} type="button" onClick={() => { setSettings({ lang: s.lang }); void send(s.text) }} lang={s.lang === 'pcm' ? 'en' : s.lang}>{s.text}</button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, i) => (m.role === 'you' ? <div key={m.id} className="msg you"><div className="bubble you">{m.text}</div></div> : answered(m, i)))
          )}
          {turn.tag === 'thinking' ? <div className="msg" role="status"><div className="bubble bot"><span className="dots" aria-hidden="true"><span /><span /><span /></span><span className="sr">{STATUS.thinking}</span></div></div> : null}
          {turn.tag === 'error' ? (
            <div className="error" role="alert">
              {turn.message}
              {denied ? ' Open your browser settings for this site, allow the microphone, then try again. You can keep typing.' : ''}
            </div>
          ) : null}
          {yoLoading ? (
            <div className="card" role="status">
              <p className="status">Loading the Yorùbá voice ({Math.round(voice.progress * 100)}%). This is a one-time download to this phone, then it works without data.</p>
              <div className="progress" style={{ marginTop: 8 }}><div style={{ width: `${Math.round(voice.progress * 100)}%` }} /></div>
            </div>
          ) : null}
          {yoFailed || voice.tag === 'failed' ? <p className="error" role="alert">Yorùbá voice could not load on this phone. Ìró Yorùbá kò lè ṣiṣẹ́ lórí fóònù yìí. The text is above.</p> : null}
        </div>
      </div>
      <div className="composer">
        <div className="wrap">
          <div className="row" style={STATUS[turn.tag] ? undefined : { display: 'none' }}>
            {STATUS[turn.tag] ? <p className="status" role="status">{STATUS[turn.tag]}</p> : null}
          </div>
          {turn.tag === 'confirmingTranscript' ? (
            <form onSubmit={submit}>
              <label htmlFor="heard" className="status">Opsis heard:</label>
              <textarea id="heard" ref={confirmRef} className="input" value={draft} maxLength={500} onChange={(e) => { setDraft(e.target.value); dispatch({ tag: 'edit', text: e.target.value }) }} />
              <div className="row2" style={{ marginTop: 10 }}>
                <button className="btn btn-primary" type="submit">Send</button>
                <button className="btn btn-quiet" type="button" onClick={() => { dispatch({ tag: 'cancel' }); setDraft('') }}>Cancel</button>
              </div>
            </form>
          ) : (
            <form onSubmit={submit}>
              <div className="micwrap" style={{ gridColumn: '1 / -1' }}>
                <button type="button" className="mic" onClick={() => void mic()} aria-pressed={turn.tag === 'listening'} aria-label={turn.tag === 'listening' ? 'Stop listening' : 'Speak your question'} disabled={turn.tag === 'thinking' || turn.tag === 'transcribing'}>
                  <Icon name={turn.tag === 'listening' ? 'stop' : 'mic'} />
                </button>
                <div style={{ flex: 1 }}>
                  <label htmlFor="q" className="sr">Your question</label>
                  <input id="q" className="input" value={draft} maxLength={500} placeholder="Ikorodu to Maryland" onChange={(e) => setDraft(e.target.value)} autoComplete="off" />
                </div>
                <button className="btn btn-primary" type="submit" disabled={!draft.trim() || turn.tag === 'thinking'}>Ask</button>
              </div>
            </form>
          )}
          {settings.lang === 'yo' && voice.tag === 'notLoaded' ? (
            <p className="hint" style={{ marginTop: 8 }}>
              The Yorùbá voice downloads once when you first tap Read aloud on a Yorùbá answer. <button type="button" className="btn btn-quiet btn-small" onClick={() => void loadYoruba()}>Download it now</button>
            </p>
          ) : null}
          {auth.tag !== 'signedIn' && messages.length === 0 ? <p className="hint" style={{ marginTop: 8 }}><Link to="/signup">Create an account</Link> to save trips and report problems.</p> : null}
        </div>
      </div>
    </div>
  )
}
