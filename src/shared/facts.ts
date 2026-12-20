import { access, fare, FAR_METRES, MINIMUM_WAGE, station, wageShare, type Access, type Station } from './transit'
import type { Chip, ReportKind } from './types'

/** Rider reports in the last 30 days, by station and kind. Reported by riders, not verified. */
export type ReportCounts = Record<string, Partial<Record<ReportKind, number>>>
export const ACCESS_REPORTS = ['no_ramp', 'broken_lift', 'unsafe_crossing'] as const
export const SRC_PRESS_OJOTA = 'Infrastructure News, 29 May 2018. Not checked by Opsis'

/** News reports about ramps at a station. Shown as reported, with the source, never as a fact Opsis has checked. */
export const PRESS_STATIONS = ['ojota'] as const
export const SRC_REPORTS = 'Rider reports, last 30 days, not verified'

export const SRC_FARE = 'LAMATA fare list, 2 Mar 2026'
export const SRC_MAP = 'OpenStreetMap, 13 Dec 2026, straight-line distance'
export const SRC_WAGE = 'National minimum wage ₦70,000 a month, 22 working days'

export type Fact =
  | { id: string; kind: 'fare'; naira: number }
  | { id: string; kind: 'wageShare'; percent: number; naira: number }
  | { id: string; kind: 'footbridge'; stationId: string; metres: number; access: Access }
  | { id: string; kind: 'crossing'; stationId: string; metres: number }
  | { id: string; kind: 'press'; stationId: string }
  | { id: string; kind: 'report'; stationId: string; report: (typeof ACCESS_REPORTS)[number]; count: number }

export type Unknown =
  | { id: string; kind: 'noFare' }
  | { id: string; kind: 'noMap'; stationId: string }
  | { id: string; kind: 'noRamp' }
  | { id: string; kind: 'straightLine' }

export type StationFacts = { station: Station; access: Access; footbridgeM: number | null; crossingM: number | null }

export type TripFacts = {
  from: StationFacts
  to: StationFacts | null
  fare: number | null
  wagePercent: number | null
  facts: Fact[]
  unknowns: Unknown[]
}

const stationFacts = (s: Station): StationFacts => ({ station: s, access: access(s), footbridgeM: s.footbridgeM, crossingM: s.crossingM })

/** The only numbers a reply may contain. Built here, from data, never by a model. */
export function computeFacts(fromId: string, toId: string | null, reports: ReportCounts = {}): TripFacts | null {
  const a = station(fromId)
  const b = toId ? station(toId) : undefined
  if (!a) return null
  const facts: Fact[] = []
  const unknowns: Unknown[] = []
  const ends = [a, ...(b ? [b] : [])]
  for (const s of ends) {
    if (s.footbridgeM === null) unknowns.push({ id: `unknown.noMap.${s.id}`, kind: 'noMap', stationId: s.id })
    else facts.push({ id: `fact.footbridge.${s.id}`, kind: 'footbridge', stationId: s.id, metres: s.footbridgeM, access: access(s) })
    if (s.crossingM !== null && s.crossingM <= FAR_METRES) facts.push({ id: `fact.crossing.${s.id}`, kind: 'crossing', stationId: s.id, metres: s.crossingM })
    if ((PRESS_STATIONS as readonly string[]).includes(s.id)) facts.push({ id: `fact.press.${s.id}`, kind: 'press', stationId: s.id })
    for (const r of ACCESS_REPORTS) {
      const count = reports[s.id]?.[r] ?? 0
      if (count > 0) facts.push({ id: `fact.report.${s.id}.${r}`, kind: 'report', stationId: s.id, report: r, count })
    }
  }
  let price: number | null = null
  let share: number | null = null
  if (b) {
    price = fare(a.id, b.id)
    if (price === null) unknowns.push({ id: 'unknown.noFare', kind: 'noFare' })
    else {
      share = wageShare(price)
      facts.push({ id: 'fact.fare', kind: 'fare', naira: price })
      facts.push({ id: 'fact.wageShare', kind: 'wageShare', percent: share, naira: MINIMUM_WAGE })
    }
  }
  unknowns.push({ id: 'unknown.noRamp', kind: 'noRamp' }, { id: 'unknown.straightLine', kind: 'straightLine' })
  return { from: stationFacts(a), to: b ? stationFacts(b) : null, fare: price, wagePercent: share, facts, unknowns }
}

/** Every number that may appear in an answer, including digits that belong to a station name ("Mile 12"). */
export function allowedNumbers(t: TripFacts): Set<number> {
  const out = new Set<number>([112, 767, 30])
  for (const f of t.facts) {
    if (f.kind === 'fare') out.add(f.naira)
    else if (f.kind === 'wageShare') out.add(f.percent)
    else if (f.kind === 'report') out.add(f.count)
    else if (f.kind === 'press') continue
    else out.add(f.metres)
  }
  for (const s of [t.from, t.to]) {
    if (!s) continue
    for (const m of s.station.name.matchAll(/\d+/g)) out.add(Number(m[0]))
  }
  return out
}

export function chipsFor(t: TripFacts): Chip[] {
  const access: Chip[] = []
  const money: Chip[] = []
  for (const f of t.facts) {
    if (f.kind === 'footbridge') access.push({ id: f.id, label: `${station(f.stationId)?.name}: footbridge ${f.metres} m`, source: SRC_MAP })
    if (f.kind === 'press') access.push({ id: f.id, label: `${station(f.stationId)?.name}: ramps reported in the news`, source: SRC_PRESS_OJOTA })
    if (f.kind === 'report') access.push({ id: f.id, label: `${station(f.stationId)?.name}: ${f.report.replace('_', ' ')} reported ${f.count}x`, source: SRC_REPORTS })
    if (f.kind === 'crossing') access.push({ id: f.id, label: `${station(f.stationId)?.name}: crossing ${f.metres} m`, source: SRC_MAP })
  }
  for (const u of t.unknowns) {
    if (u.kind === 'noMap') access.push({ id: u.id, label: `${station(u.stationId)?.name}: not mapped`, source: 'No stop in the map snapshot, so Opsis does not know' })
    if (u.kind === 'noFare') money.push({ id: u.id, label: 'No listed fare', source: 'LAMATA has not published this pair' })
  }
  if (t.fare !== null) money.push({ id: 'fact.fare', label: `Fare ₦${t.fare}`, source: SRC_FARE })
  if (t.wagePercent !== null) money.push({ id: 'fact.wageShare', label: `${t.wagePercent}% of minimum wage`, source: SRC_WAGE })
  return [...access, ...money]
}
