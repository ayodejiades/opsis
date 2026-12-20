import { allowedNumbers, chipsFor, computeFacts, type ReportCounts, type TripFacts } from './facts'
import { toOptions, type Resolution } from './resolve'
import { STRINGS, renderTrip } from './templates'
import { detectLang, detectNeed, isEmergency, parse } from './understand'
import { station } from './transit'
import { matchMode, modeAnswer } from './modes'
import { findMentions } from './resolve'
import type { Answer, Clarify, Lang, Need } from './types'

export type AskInput = {
  text: string
  lang: Lang
  need: Need
  /** Stations the rider tapped to answer a question. Overrides what the text resolved to. */
  pick?: { origin?: string; destination?: string }
  /** Rider report counts for the last 30 days, supplied by the server. */
  reports?: ReportCounts
}

/** What the answer pipeline decided before any model is asked to phrase it. */
export type Plan =
  | { kind: 'final'; answer: Answer }
  | { kind: 'phrase'; lang: Lang; need: Need; facts: TripFacts; template: string; allowed: ReadonlySet<number>; required: number[]; mustName: string[]; emergencyLine: string | null; base: Answer }

const answerBase = (lang: Lang): Answer => ({ lang, text: '', clarify: null, chips: [], trip: null, emergency: false, via: 'template' })

function question(slot: 'origin' | 'destination', r: Extract<Resolution, { kind: 'ask' }>, other: string | null): Clarify {
  return { slot, raw: r.raw, options: toOptions(r.options), other }
}

/** Understand, resolve and compute facts in pure TypeScript. Runs identically in the browser and the Worker. */
export function plan(input: AskInput): Plan {
  const text = input.text.slice(0, 500)
  const lang = detectLang(text, input.lang)
  const need = detectNeed(text, input.need)
  const t = STRINGS[lang]
  const emergencyLine = isEmergency(text) ? t.emergency : null
  const lead = (body: string) => (emergencyLine ? `${emergencyLine}\n${body}` : body)
  const base = { ...answerBase(lang), emergency: emergencyLine !== null }
  const final = (body: string, extra: Partial<Answer> = {}): Plan => ({ kind: 'final', answer: { ...base, text: lead(body), ...extra } })

  const parsed = parse(text)
  if (parsed.injection) return final(t.refuse)

  const mode = matchMode(text)
  if (mode && findMentions(text).length === 0) {
    const m = modeAnswer(mode, lang)
    return final(m.text, { chips: m.chips })
  }

  let origin = parsed.origin
  let destination = parsed.destination
  if (input.pick?.origin) origin = { kind: 'ok', id: input.pick.origin }
  if (input.pick?.destination) destination = { kind: 'ok', id: input.pick.destination }

  if (origin.kind === 'ask') return final(t.ask(origin.raw), { clarify: question('origin', origin, destination.kind === 'ok' ? destination.id : null) })
  if (destination.kind === 'ask') return final(t.ask(destination.raw), { clarify: question('destination', destination, origin.kind === 'ok' ? origin.id : null) })

  if (origin.kind === 'ok' && destination.kind === 'ok') {
    if (origin.id === destination.id) return final(t.same)
    return phrase(lang, need, origin.id, destination.id, base, emergencyLine, input.reports)
  }
  if (origin.kind === 'ok') {
    // A station alone: say what is known about it, and ask where the rider is going.
    const solo = computeFacts(origin.id, null, input.reports)
    if (!solo) return final(t.help)
    const name = station(origin.id)?.name ?? origin.id
    const body = `${renderTrip(lang, need, solo)}\n${t.stationOnly(name)}`
    return { kind: 'final', answer: { ...base, text: lead(body), chips: chipsFor(solo) } }
  }
  if (parsed.intent === 'smalltalk') return final(t.hello)
  if (parsed.intent === 'fare' || parsed.intent === 'crossing') return final(t.askBoth)
  return final(t.out)
}

function phrase(lang: Lang, need: Need, from: string, to: string, base: Answer, emergencyLine: string | null, reports?: ReportCounts): Plan {
  const facts = computeFacts(from, to, reports)
  if (!facts) return { kind: 'final', answer: { ...base, text: STRINGS[lang].help } }
  const template = renderTrip(lang, need, facts)
  const answer: Answer = { ...base, text: emergencyLine ? `${emergencyLine}\n${template}` : template, chips: chipsFor(facts), trip: { from, to } }
  const required = facts.facts.flatMap((f) => (f.kind === 'fare' ? [f.naira] : f.kind === 'wageShare' ? (need === 'low_literacy' || need === 'blind_low_vision' ? [] : [f.percent]) : f.kind === 'report' ? [f.count] : f.kind === 'press' ? [] : [f.metres]))
  const mustName = facts.unknowns.flatMap((u) => (u.kind === 'noMap' ? [station(u.stationId)?.name ?? ''] : []))
  return { kind: 'phrase', lang, need, facts, template, allowed: allowedNumbers(facts), required, mustName, emergencyLine, base: answer }
}

/** The answer with no model: what the browser shows offline and what DEMO_MODE returns. */
export function answerWithTemplates(input: AskInput): Answer {
  const p = plan(input)
  return p.kind === 'final' ? p.answer : p.base
}
