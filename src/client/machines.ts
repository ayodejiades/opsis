import { assertNever, type Answer, type ReportKind } from '../shared/types'

/* Every stateful flow is a discriminated union of states, a union of events and one pure transition.
   An event that makes no sense in the current state returns the same state. */

// ---- auth
export type AuthState =
  | { tag: 'signedOut' }
  | { tag: 'signingIn' }
  | { tag: 'signedIn'; name: string; demo: boolean }
  | { tag: 'error'; message: string }
export type AuthEvent =
  | { tag: 'submit' }
  | { tag: 'success'; name: string; demo: boolean }
  | { tag: 'failure'; message: string }
  | { tag: 'signOut' }
  | { tag: 'dismiss' }
  | { tag: 'restored'; name: string; demo: boolean }

export function authTransition(s: AuthState, e: AuthEvent): AuthState {
  switch (e.tag) {
    case 'submit':
      return s.tag === 'signedOut' || s.tag === 'error' ? { tag: 'signingIn' } : s
    case 'success':
      return s.tag === 'signingIn' ? { tag: 'signedIn', name: e.name, demo: e.demo } : s
    case 'restored':
      return s.tag === 'signedOut' ? { tag: 'signedIn', name: e.name, demo: e.demo } : s
    case 'failure':
      return s.tag === 'signingIn' ? { tag: 'error', message: e.message } : s
    case 'signOut':
      return s.tag === 'signedIn' ? { tag: 'signedOut' } : s
    case 'dismiss':
      return s.tag === 'error' ? { tag: 'signedOut' } : s
    default:
      return assertNever(e)
  }
}

// ---- one assistant turn
export type TurnState =
  | { tag: 'idle' }
  | { tag: 'listening' }
  | { tag: 'transcribing' }
  | { tag: 'confirmingTranscript'; text: string }
  | { tag: 'thinking'; text: string }
  | { tag: 'speaking'; answerIndex: number }
  | { tag: 'error'; message: string }
export type TurnEvent =
  | { tag: 'startListening' }
  | { tag: 'heard'; text: string }
  | { tag: 'needsTranscription' }
  | { tag: 'transcript'; text: string }
  | { tag: 'edit'; text: string }
  | { tag: 'cancel' }
  | { tag: 'send'; text: string }
  | { tag: 'answered'; answer: Answer; autoplay: boolean; index: number }
  | { tag: 'speak'; index: number }
  | { tag: 'speechEnded' }
  | { tag: 'fail'; message: string }

export function turnTransition(s: TurnState, e: TurnEvent): TurnState {
  switch (e.tag) {
    case 'startListening':
      return s.tag === 'idle' || s.tag === 'error' ? { tag: 'listening' } : s
    case 'heard':
      return s.tag === 'listening' ? { tag: 'confirmingTranscript', text: e.text } : s
    case 'needsTranscription':
      return s.tag === 'listening' ? { tag: 'transcribing' } : s
    case 'transcript':
      return s.tag === 'transcribing' ? { tag: 'confirmingTranscript', text: e.text } : s
    case 'edit':
      return s.tag === 'confirmingTranscript' ? { tag: 'confirmingTranscript', text: e.text } : s
    case 'cancel':
      return s.tag === 'listening' || s.tag === 'transcribing' || s.tag === 'confirmingTranscript' || s.tag === 'speaking' || s.tag === 'error' ? { tag: 'idle' } : s
    case 'send':
      return s.tag === 'idle' || s.tag === 'confirmingTranscript' || s.tag === 'error' || s.tag === 'speaking' ? { tag: 'thinking', text: e.text } : s
    case 'answered':
      return s.tag === 'thinking' ? (e.autoplay ? { tag: 'speaking', answerIndex: e.index } : { tag: 'idle' }) : s
    case 'speak':
      return s.tag === 'idle' || s.tag === 'speaking' ? { tag: 'speaking', answerIndex: e.index } : s
    case 'speechEnded':
      return s.tag === 'speaking' ? { tag: 'idle' } : s
    case 'fail':
      return s.tag === 'idle' ? s : { tag: 'error', message: e.message }
    default:
      return assertNever(e)
  }
}

// ---- Yoruba voice model
export type VoiceModelState =
  | { tag: 'notLoaded' }
  | { tag: 'downloading'; progress: number }
  | { tag: 'ready' }
  | { tag: 'failed'; reason: string }
export type VoiceModelEvent = { tag: 'load' } | { tag: 'progress'; progress: number } | { tag: 'loaded' } | { tag: 'error'; reason: string }

export function voiceModelTransition(s: VoiceModelState, e: VoiceModelEvent): VoiceModelState {
  switch (e.tag) {
    case 'load':
      return s.tag === 'notLoaded' || s.tag === 'failed' ? { tag: 'downloading', progress: 0 } : s
    case 'progress':
      return s.tag === 'downloading' ? { tag: 'downloading', progress: Math.max(0, Math.min(1, e.progress)) } : s
    case 'loaded':
      return s.tag === 'downloading' ? { tag: 'ready' } : s
    case 'error':
      return s.tag === 'downloading' ? { tag: 'failed', reason: e.reason } : s
    default:
      return assertNever(e)
  }
}

// ---- problem report form
export type ReportState =
  | { tag: 'editing'; station: string | null; kind: ReportKind | null; note: string }
  | { tag: 'submitting'; station: string; kind: ReportKind; note: string }
  | { tag: 'sent'; station: string }
  | { tag: 'failed'; station: string; kind: ReportKind; note: string; message: string }
export type ReportEvent =
  | { tag: 'setStation'; station: string }
  | { tag: 'setKind'; kind: ReportKind }
  | { tag: 'setNote'; note: string }
  | { tag: 'submit' }
  | { tag: 'accepted' }
  | { tag: 'rejected'; message: string }
  | { tag: 'another' }

export const emptyReport: ReportState = { tag: 'editing', station: null, kind: null, note: '' }

export function reportTransition(s: ReportState, e: ReportEvent): ReportState {
  switch (e.tag) {
    case 'setStation':
      return s.tag === 'editing' ? { ...s, station: e.station } : s.tag === 'failed' ? { tag: 'editing', station: e.station, kind: s.kind, note: s.note } : s
    case 'setKind':
      return s.tag === 'editing' ? { ...s, kind: e.kind } : s.tag === 'failed' ? { tag: 'editing', station: s.station, kind: e.kind, note: s.note } : s
    case 'setNote':
      return s.tag === 'editing' ? { ...s, note: e.note.slice(0, 300) } : s
    case 'submit':
      if (s.tag === 'editing' && s.station && s.kind) return { tag: 'submitting', station: s.station, kind: s.kind, note: s.note }
      if (s.tag === 'failed') return { tag: 'submitting', station: s.station, kind: s.kind, note: s.note }
      return s
    case 'accepted':
      return s.tag === 'submitting' ? { tag: 'sent', station: s.station } : s
    case 'rejected':
      return s.tag === 'submitting' ? { tag: 'failed', station: s.station, kind: s.kind, note: s.note, message: e.message } : s
    case 'another':
      return s.tag === 'sent' ? emptyReport : s
    default:
      return assertNever(e)
  }
}

// ---- connectivity
export type NetState = { tag: 'online' } | { tag: 'offline' }
export type NetEvent = { tag: 'wentOnline' } | { tag: 'wentOffline' }
export function netTransition(s: NetState, e: NetEvent): NetState {
  switch (e.tag) {
    case 'wentOnline':
      return s.tag === 'offline' ? { tag: 'online' } : s
    case 'wentOffline':
      return s.tag === 'online' ? { tag: 'offline' } : s
    default:
      return assertNever(e)
  }
}
