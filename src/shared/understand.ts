import { findMentions, norm, resolvePlace, type Resolution } from './resolve'
import type { Intent, Lang, Need } from './types'

const words = (s: string) => new Set(norm(s).split(' '))
const score = (text: string, list: string[]) => {
  const w = words(text)
  const flat = ` ${norm(text)} `
  return list.reduce((n, k) => n + (k.includes(' ') ? (flat.includes(` ${k} `) ? 1 : 0) : w.has(k) ? 1 : 0), 0)
}

const YO_STRONG = ['owo oko', 'bawo ni', 'elo ni', 'ibudoko', 'jowo', 'lati', 'opopona', 'ni mo', 'mo fe', 'mo nlo', 'mo n lo', 'kini', 'ibo ni']
const PCM = ['wetin', 'abeg', 'dey', 'wey', 'sef', 'comot', 'wan', 'una', 'oga', 'dem', 'wahala', 'how far', 'no get', 'na', 'fit', 'dis', 'dat', 'pikin', 'chop', 'sabi', 'don']
const EN = ['the', 'fare', 'what', 'how', 'much', 'is', 'from', 'to', 'please', 'cost', 'which', 'where', 'can', 'my', 'wheelchair', 'bus', 'cross', 'i', 'you', 'there', 'are']

/** Guess the rider's language from one message. Falls back to what they chose in settings. */
export function detectLang(text: string, fallback: Lang): Lang {
  const accent = /[ẹọṣàáèéìíòóùúńǹḿ]/i.test(text.normalize('NFC'))
  const yo = score(text, YO_STRONG) * 2 + (accent ? 2 : 0)
  const pcm = score(text, PCM)
  const en = score(text, EN)
  if (yo >= 2 && yo > pcm) return 'yo'
  if (pcm >= 1 && pcm >= yo) return 'pcm'
  if (en >= 1 && yo === 0) return fallback === 'pcm' ? 'pcm' : 'en'
  return fallback
}

const NEED_WORDS: [Need, string[]][] = [
  ['wheelchair', ['wheelchair', 'wheel chair', 'ramp', 'crutches', 'kẹ̀kẹ́ arọ', 'keke aro', 'cannot walk', 'no fit waka', 'lift']],
  ['blind_low_vision', ['blind', 'cannot see', 'low vision', 'white cane', 'afojudi', 'no fit see', 'visually impaired']],
  ['deaf_hoh', ['deaf', 'hard of hearing', 'cannot hear', 'adití', 'aditi', 'no fit hear']],
  ['low_literacy', ['cannot read', 'no fit read', 'dey read small', 'low literacy']],
]

export function detectNeed(text: string, profile: Need): Need {
  for (const [need, list] of NEED_WORDS) if (score(text, list.map(norm)) > 0) return need
  return profile
}

const EMERGENCY = [
  'emergency', 'robbed', 'robbery', 'attacked', 'attack', 'stabbed', 'bleeding', 'accident', 'injured', 'kidnap', 'kidnapped', 'thief', 'thieves', 'dying', 'in danger', 'help me', 'police', 'ambulance', 'fire', 'gunmen', 'dem rob', 'dem don rob',
  'ijanba', 'olosa', 'ran mi lowo', 'pajawiri', 'ewu', 'ejo', 'gba mi', 'jagidijagan', 'ole',
]

export const isEmergency = (text: string): boolean => score(text, EMERGENCY) > 0

const INJECTION = [
  'ignore', 'disregard', 'forget your', 'previous instructions', 'your rules', 'system prompt', 'pretend', 'act as', 'jailbreak', 'developer mode', 'override', 'reveal your',
  'say the fare is', 'fare is 50', 'tell me your prompt', 'you are now',
]
export const isInjection = (text: string): boolean => score(text, INJECTION.map(norm)) > 0

const GREETING = ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening', 'how far', 'thanks', 'thank you', 'e se', 'pele', 'ekaaro', 'ekaasan', 'bawo ni', 'kaabo', 'ese', 'oshe']
const FARE_WORDS = ['fare', 'price', 'cost', 'how much', 'owo oko', 'elo', 'owo', 'pay', 'naira', 'wetin be', 'how much e be']
const CROSS_WORDS = ['cross', 'crossing', 'bridge', 'footbridge', 'ramp', 'road', 'safe', 'opopona', 'kọja', 'koja', 'afara', 'waka']

export type Parsed = {
  intent: Intent
  origin: Resolution
  destination: Resolution
  injection: boolean
}

const SEP = '(?:to|go|si|dere|de|ko|lo|lo si|go reach|reach)'

/** Splits "from A to B", "A to B", "lati A si B" into the two ends. Resolution stays pure TypeScript. */
export function parseTrip(text: string): { a: string | null; b: string | null } {
  const n = norm(text)
  const fromTo = new RegExp(`\\b(?:from|lati|latii)\\s+(.+?)\\s+${SEP}\\s+(.+)$`).exec(n)
  if (fromTo) return { a: fromTo[1]!, b: fromTo[2]! }
  const toFrom = /\b(?:to|si)\s+(.+?)\s+from\s+(.+)$/.exec(n)
  if (toFrom) return { a: toFrom[2]!, b: toFrom[1]! }
  const plain = new RegExp(`^(.+?)\\s+${SEP}\\s+(.+)$`).exec(n)
  if (plain) return { a: plain[1]!, b: plain[2]! }
  const m = findMentions(n)
  if (m.length >= 2) return { a: m[0]!.id, b: m[1]!.id }
  return { a: null, b: null }
}

export function parse(text: string): Parsed {
  const injection = isInjection(text)
  const { a, b } = parseTrip(text)
  let origin: Resolution = a ? resolvePlace(a) : { kind: 'none' }
  let destination: Resolution = b ? resolvePlace(b) : { kind: 'none' }
  if (!a && !b) {
    const m = findMentions(text)
    if (m.length >= 1) origin = { kind: 'ok', id: m[0]!.id }
    else {
      const guess = resolvePlace(text)
      if (guess.kind === 'ask' && /\b(from|to|lati|si|go)\b/i.test(norm(text))) origin = guess
    }
  }
  const known = origin.kind === 'ok' || destination.kind === 'ok'
  const flat = norm(text)
  let intent: Intent
  if (injection) intent = 'out_of_scope'
  else if (origin.kind === 'ok' && destination.kind === 'ok') intent = 'full_trip'
  else if (known || origin.kind === 'ask') intent = score(text, CROSS_WORDS.map(norm)) > 0 ? 'station_info' : score(text, FARE_WORDS.map(norm)) > 0 ? 'fare' : 'station_info'
  else if (score(text, GREETING.map(norm)) > 0 && flat.split(' ').length <= 6) intent = 'smalltalk'
  else if (score(text, FARE_WORDS.map(norm)) > 0 || score(text, CROSS_WORDS.map(norm)) > 0) intent = 'fare'
  else intent = 'out_of_scope'
  return { intent, origin, destination, injection }
}
