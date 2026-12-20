import { useSyncExternalStore } from 'react'
import { voiceModelTransition, type VoiceModelEvent, type VoiceModelState } from './machines'
import type { Lang } from '../shared/types'

/* ---------- speaking: browser voices for English and Pidgin ---------- */

export const canSpeak = (): boolean => 'speechSynthesis' in window

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = speechSynthesis.getVoices()
  return voices.find((v) => v.lang.replace('_', '-').toLowerCase() === 'en-ng') ?? voices.find((v) => v.lang.toLowerCase().startsWith('en')) ?? null
}

let stopYoruba: (() => void) | null = null

export function stopSpeaking(): void {
  if (canSpeak()) speechSynthesis.cancel()
  stopYoruba?.()
  stopYoruba = null
}

function speakBrowser(text: string, rate: number): Promise<void> {
  return new Promise((resolve) => {
    if (!canSpeak()) return resolve()
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    const v = pickVoice()
    if (v) {
      u.voice = v
      u.lang = v.lang
    } else u.lang = 'en-NG'
    u.rate = rate
    u.onend = () => resolve()
    u.onerror = () => resolve()
    speechSynthesis.speak(u)
  })
}

/* ---------- Yoruba: on-device model, loaded only when first needed ---------- */

type Pipe = (text: string) => Promise<{ audio: Float32Array; sampling_rate: number }>
type Transformers = { pipeline: (task: string, model: string, opts: Record<string, unknown>) => Promise<Pipe> }

const TRANSFORMERS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2'
let model: VoiceModelState = { tag: 'notLoaded' }
let pipe: Pipe | null = null
let loading: Promise<boolean> | null = null
const listeners = new Set<() => void>()
const send = (e: VoiceModelEvent) => {
  const next = voiceModelTransition(model, e)
  if (next !== model) {
    model = next
    listeners.forEach((f) => f())
  }
}

export const useVoiceModel = (): VoiceModelState =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    () => model,
  )

export function loadYoruba(): Promise<boolean> {
  if (pipe) return Promise.resolve(true)
  if (loading) return loading
  send({ tag: 'load' })
  loading = (async () => {
    try {
      const mod = (await import(/* @vite-ignore */ TRANSFORMERS)) as Transformers
      pipe = await mod.pipeline('text-to-speech', 'Xenova/mms-tts-yor', {
        dtype: 'q8',
        progress_callback: (p: { status?: string; progress?: number }) => {
          if (p.status === 'progress' && typeof p.progress === 'number') send({ tag: 'progress', progress: p.progress / 100 })
        },
      })
      send({ tag: 'loaded' })
      return true
    } catch (e) {
      send({ tag: 'error', reason: e instanceof Error ? e.message : 'unknown' })
      return false
    } finally {
      loading = null
    }
  })()
  return loading
}

/** The model reads Latin letters and dots under letters. Tone marks are not in its vocabulary, so they are dropped. */
const forModel = (t: string) => t.normalize('NFD').replace(/[\u0300\u0301\u0304]/g, '').normalize('NFC').toLowerCase()

async function speakYoruba(text: string, rate: number): Promise<boolean> {
  if (!(await loadYoruba()) || !pipe) return false
  const make = pipe
  // Speak sentence by sentence so the first audio starts early and the next one is made while it plays.
  const parts = text.split(/\n|(?<=[.!?])\s+/).map((x) => x.trim()).filter((x) => x.length > 1)
  const ctx = new AudioContext()
  let stopped = false
  let current: AudioBufferSourceNode | null = null
  stopYoruba = () => {
    stopped = true
    try {
      current?.stop()
    } catch {
      /* already stopped */
    }
    void ctx.close()
  }
  const synth = async (t: string) => {
    const out = await make(forModel(t))
    const buf = ctx.createBuffer(1, out.audio.length, out.sampling_rate)
    buf.copyToChannel(out.audio as Float32Array<ArrayBuffer>, 0)
    return buf
  }
  let next = parts.length ? synth(parts[0]!) : null
  for (let i = 0; i < parts.length && !stopped; i++) {
    const buf = await next!
    next = i + 1 < parts.length ? synth(parts[i + 1]!) : null
    if (stopped) break
    await new Promise<void>((resolve) => {
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.playbackRate.value = rate
      src.connect(ctx.destination)
      src.onended = () => resolve()
      current = src
      src.start()
    })
  }
  if (!stopped) void ctx.close()
  return true
}

/** Reads an answer aloud. Returns false only when Yoruba voice could not load. English and Pidgin use browser voices. */
export async function speak(text: string, lang: Lang, rate: number): Promise<boolean> {
  stopSpeaking()
  if (lang === 'yo') return speakYoruba(text, rate)
  await speakBrowser(text.replace(/\n/g, ' '), rate)
  return true
}

/* ---------- listening ---------- */

type SR = {
  lang: string
  interimResults: boolean
  continuous: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type SRCtor = new () => SR
const SRClass = (): SRCtor | null => {
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export type ListenEvent = { tag: 'text'; text: string } | { tag: 'recorded'; blob: Blob } | { tag: 'denied' } | { tag: 'failed'; message: string }
export type Listener = { stop: () => void }

async function record(onEvent: (e: ListenEvent) => void): Promise<Listener> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const rec = new MediaRecorder(stream)
    const chunks: Blob[] = []
    rec.ondataavailable = (e) => chunks.push(e.data)
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      onEvent({ tag: 'recorded', blob: new Blob(chunks, { type: rec.mimeType }) })
    }
    rec.start()
    const t = window.setTimeout(() => rec.state === 'recording' && rec.stop(), 15000)
    return { stop: () => { window.clearTimeout(t); if (rec.state === 'recording') rec.stop() } }
  } catch (e) {
    onEvent(e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? { tag: 'denied' } : { tag: 'failed', message: 'No microphone was found.' })
    return { stop: () => undefined }
  }
}

/** Uses on-device recognition where the browser has it, and a recording sent to the server where it does not. */
export async function listen(lang: Lang, onEvent: (e: ListenEvent) => void): Promise<Listener> {
  const Ctor = SRClass()
  if (!Ctor) return record(onEvent)
  const r = new Ctor()
  r.lang = lang === 'yo' ? 'yo-NG' : 'en-NG'
  r.interimResults = false
  r.continuous = false
  let got = false
  let fallback: Listener | null = null
  r.onresult = (e) => {
    const text = Array.from(e.results).map((x) => x[0]?.transcript ?? '').join(' ').trim()
    if (text) {
      got = true
      onEvent({ tag: 'text', text })
    }
  }
  r.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      got = true
      onEvent({ tag: 'denied' })
    } else if (e.error === 'language-not-supported' || e.error === 'network') {
      got = true
      void record(onEvent).then((l) => (fallback = l))
    } else if (e.error !== 'aborted') {
      got = true
      onEvent({ tag: 'failed', message: 'Opsis did not hear anything. Try again, or type your question.' })
    }
  }
  r.onend = () => {
    if (!got) onEvent({ tag: 'failed', message: 'Opsis did not hear anything. Try again, or type your question.' })
  }
  r.start()
  return { stop: () => (fallback ? fallback.stop() : r.stop()) }
}

/** Mono 16 kHz WAV, the one audio format every transcription model accepts. */
export async function toWav(blob: Blob): Promise<ArrayBuffer> {
  const ctx = new AudioContext()
  const audio = await ctx.decodeAudioData(await blob.arrayBuffer())
  void ctx.close()
  const rate = 16000
  const offline = new OfflineAudioContext(1, Math.ceil(audio.duration * rate), rate)
  const src = offline.createBufferSource()
  src.buffer = audio
  src.connect(offline.destination)
  src.start()
  const pcm = (await offline.startRendering()).getChannelData(0)
  const out = new DataView(new ArrayBuffer(44 + pcm.length * 2))
  const str = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)))
  str(0, 'RIFF'); out.setUint32(4, 36 + pcm.length * 2, true); str(8, 'WAVE'); str(12, 'fmt ')
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, rate, true)
  out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, pcm.length * 2, true)
  pcm.forEach((v, i) => out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true))
  return out.buffer
}
