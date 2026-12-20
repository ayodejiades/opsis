import { describe, expect, it } from 'vitest'
import { authTransition, emptyReport, netTransition, reportTransition, turnTransition, voiceModelTransition, type AuthEvent, type TurnEvent } from './machines'
import type { Answer } from '../shared/types'

const answer: Answer = { lang: 'en', text: 'x', clarify: null, chips: [], trip: null, emergency: false, via: 'template' }

describe('auth', () => {
  it('signs in and out', () => {
    let s = authTransition({ tag: 'signedOut' }, { tag: 'submit' })
    expect(s.tag).toBe('signingIn')
    s = authTransition(s, { tag: 'success', name: 'A', demo: false })
    expect(s).toEqual({ tag: 'signedIn', name: 'A', demo: false })
    expect(authTransition(s, { tag: 'signOut' }).tag).toBe('signedOut')
  })
  it('shows an error, then allows another try', () => {
    const e = authTransition({ tag: 'signingIn' }, { tag: 'failure', message: 'no' })
    expect(e).toEqual({ tag: 'error', message: 'no' })
    expect(authTransition(e, { tag: 'submit' }).tag).toBe('signingIn')
  })
  it('ignores illegal events', () => {
    const out = { tag: 'signedOut' } as const
    const illegal: AuthEvent[] = [{ tag: 'success', name: 'A', demo: false }, { tag: 'failure', message: 'x' }, { tag: 'signOut' }]
    for (const ev of illegal) expect(authTransition(out, ev)).toBe(out)
  })
})

describe('assistant turn', () => {
  it('voice path: listen, hear, confirm, send, answer, speak', () => {
    let s = turnTransition({ tag: 'idle' }, { tag: 'startListening' })
    s = turnTransition(s, { tag: 'heard', text: 'hi' })
    expect(s).toEqual({ tag: 'confirmingTranscript', text: 'hi' })
    s = turnTransition(s, { tag: 'send', text: 'hi' })
    expect(s.tag).toBe('thinking')
    s = turnTransition(s, { tag: 'answered', answer, autoplay: true, index: 3 })
    expect(s).toEqual({ tag: 'speaking', answerIndex: 3 })
    expect(turnTransition(s, { tag: 'speechEnded' }).tag).toBe('idle')
  })
  it('recorded audio goes through transcribing', () => {
    let s = turnTransition({ tag: 'listening' }, { tag: 'needsTranscription' })
    s = turnTransition(s, { tag: 'transcript', text: 'hello' })
    expect(s.tag).toBe('confirmingTranscript')
  })
  it('without autoplay the turn returns to idle', () => {
    expect(turnTransition({ tag: 'thinking', text: 'x' }, { tag: 'answered', answer, autoplay: false, index: 0 }).tag).toBe('idle')
  })
  it('illegal events return the same state', () => {
    const idle = { tag: 'idle' } as const
    const illegal: TurnEvent[] = [{ tag: 'heard', text: 'x' }, { tag: 'transcript', text: 'x' }, { tag: 'speechEnded' }, { tag: 'answered', answer, autoplay: true, index: 0 }, { tag: 'edit', text: 'x' }, { tag: 'fail', message: 'x' }]
    for (const ev of illegal) expect(turnTransition(idle, ev)).toBe(idle)
    const thinking = { tag: 'thinking', text: 'x' } as const
    expect(turnTransition(thinking, { tag: 'startListening' })).toBe(thinking)
    expect(turnTransition(thinking, { tag: 'send', text: 'y' })).toBe(thinking)
  })
  it('an error can be dismissed', () => {
    const e = turnTransition({ tag: 'thinking', text: 'x' }, { tag: 'fail', message: 'down' })
    expect(e.tag).toBe('error')
    expect(turnTransition(e, { tag: 'cancel' }).tag).toBe('idle')
  })
})

describe('voice model', () => {
  it('downloads then is ready', () => {
    let s = voiceModelTransition({ tag: 'notLoaded' }, { tag: 'load' })
    s = voiceModelTransition(s, { tag: 'progress', progress: 0.5 })
    expect(s).toEqual({ tag: 'downloading', progress: 0.5 })
    expect(voiceModelTransition(s, { tag: 'loaded' }).tag).toBe('ready')
  })
  it('failure can be retried', () => {
    const f = voiceModelTransition({ tag: 'downloading', progress: 0.1 }, { tag: 'error', reason: 'x' })
    expect(voiceModelTransition(f, { tag: 'load' }).tag).toBe('downloading')
  })
  it('ignores progress when not downloading', () => {
    const r = { tag: 'ready' } as const
    expect(voiceModelTransition(r, { tag: 'progress', progress: 0.2 })).toBe(r)
    expect(voiceModelTransition(r, { tag: 'load' })).toBe(r)
  })
})

describe('report form', () => {
  it('needs a station and a kind before it submits', () => {
    expect(reportTransition(emptyReport, { tag: 'submit' })).toBe(emptyReport)
    let s = reportTransition(emptyReport, { tag: 'setStation', station: 'tbs' })
    s = reportTransition(s, { tag: 'setKind', kind: 'no_ramp' })
    s = reportTransition(s, { tag: 'submit' })
    expect(s.tag).toBe('submitting')
    expect(reportTransition(s, { tag: 'accepted' })).toEqual({ tag: 'sent', station: 'tbs' })
  })
  it('keeps the form after a failure', () => {
    const f = reportTransition({ tag: 'submitting', station: 'tbs', kind: 'no_ramp', note: 'n' }, { tag: 'rejected', message: 'm' })
    expect(f.tag).toBe('failed')
    expect(reportTransition(f, { tag: 'submit' }).tag).toBe('submitting')
  })
  it('ignores events out of order', () => {
    expect(reportTransition(emptyReport, { tag: 'accepted' })).toBe(emptyReport)
  })
})

describe('connectivity', () => {
  it('toggles and ignores repeats', () => {
    const on = { tag: 'online' } as const
    expect(netTransition(on, { tag: 'wentOnline' })).toBe(on)
    expect(netTransition(on, { tag: 'wentOffline' }).tag).toBe('offline')
  })
})
