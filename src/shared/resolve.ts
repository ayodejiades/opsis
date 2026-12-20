import { stations } from './transit'
import type { Option } from './types'

/** Lowercase, no tone marks or dots, no punctuation. "Ìkòròdú" and "ikorodu" compare equal. */
export function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const SYNONYMS: Record<string, string[]> = {
  ikorodu: ['ikorodu', 'ikorodu garage', 'ikorodu terminal', 'ikorodu bus terminal', 'ikorodu brt', 'ikorodu town', 'ikorodu bus stop', 'ikorodu bustop'],
  agric: ['agric', 'agric bus stop', 'agric bustop', 'agric ikorodu'],
  irawo: ['irawo', 'irawo bus stop', 'irawo bustop'],
  mile12: ['mile 12', 'mile12', 'mile twelve', 'mile 12 market', 'mile 12 bus stop', 'mile 12 bustop', 'maili 12', 'mile 12 garage'],
  ketu: ['ketu', 'ketu bus stop', 'ketu bustop', 'ketu market'],
  ojota: ['ojota', 'ojota bus stop', 'ojota bustop', 'ojota motor park', 'ojota interchange'],
  maryland: ['maryland', 'maryland bus stop', 'maryland bustop', 'maryland mall', 'mary land', 'maryland brt', 'maryland junction'],
  anthony: ['anthony', 'anthony bus stop', 'anthony bustop', 'anthony village'],
  obanikoro: ['obanikoro', 'obanikoro bus stop', 'obanikoro bustop'],
  palmgrove: ['palmgrove', 'palm grove', 'palmgrove bus stop', 'palmgrove bustop'],
  fadeyi: ['fadeyi', 'fadeyi bus stop', 'fadeyi bustop'],
  barracks: ['barracks', 'barrack', 'barracks bus stop', 'barracks bustop'],
  tbs: ['tbs', 'tbs terminal', 'tafawa balewa square', 'tafawa balewa', 'tbs lagos island'],
}

/** Names that sit near a mapped station but are a different stop. Opsis asks instead of treating them as equal. */
const NEARBY: Record<string, string[]> = {
  cms: ['tbs'],
  marina: ['tbs'],
  'lagos island': ['tbs'],
  oshodi: ['palmgrove'],
}

const PHRASES = new Map<string, string>()
for (const [id, list] of Object.entries(SYNONYMS)) for (const p of list) PHRASES.set(norm(p), id)
const MAX_WORDS = 4

export type Mention = { id: string; start: number; end: number }

/** Every known station named in the text, longest phrase first, in reading order. */
export function findMentions(text: string): Mention[] {
  const words = norm(text).split(' ').filter(Boolean)
  const found: Mention[] = []
  let i = 0
  while (i < words.length) {
    let hit: Mention | null = null
    for (let n = Math.min(MAX_WORDS, words.length - i); n >= 1; n--) {
      const id = PHRASES.get(words.slice(i, i + n).join(' '))
      if (id) {
        hit = { id, start: i, end: i + n }
        break
      }
    }
    if (hit) {
      found.push(hit)
      i = hit.end
    } else i++
  }
  return found
}

export function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j]!
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return row[b.length]!
}

const FILLER = new Set(
  ('the a an fare fares price cost how much what is be are wetin abeg please pls for na from to go si lati me i my want wan dey tell show can you ' +
    'ride bus brt trip travel take journey cross crossing road bridge footbridge ramp wheelchair ni ti ko kini elo ni owo oko ' +
    'jowo jọwọ now today going comot reach reach get there station stop bustop terminal and or with in at of on it this that do does know ' +
    'ibudoko ona').split(' '),
)

const cleanWords = (s: string): string[] => norm(s).split(' ').filter((w) => w && !FILLER.has(w))

export type Resolution =
  | { kind: 'ok'; id: string }
  | { kind: 'ask'; raw: string; options: string[] }
  | { kind: 'none' }

function nearest(words: string[], limit: number): string[] {
  const scored = stations.map((s) => {
    const names = (SYNONYMS[s.id] ?? [s.name]).flatMap((p) => norm(p).split(' ')).filter((w) => w.length > 2)
    let best = 99
    for (const w of words) for (const n of names) best = Math.min(best, distance(w, n))
    return { id: s.id, best }
  })
  return scored.sort((a, b) => a.best - b.best).slice(0, limit).map((x) => x.id)
}

/** One end of a trip, as the rider wrote it. Never guesses: a near miss or an unknown name becomes a question. */
export function resolvePlace(segment: string): Resolution {
  const n = norm(segment)
  if (!n) return { kind: 'none' }
  const mentions = findMentions(n)
  if (mentions.length > 0) return { kind: 'ok', id: mentions[0]!.id }
  for (const [name, ids] of Object.entries(NEARBY)) if (` ${n} `.includes(` ${name} `)) return { kind: 'ask', raw: segment.trim(), options: ids }
  const words = cleanWords(n)
  if (words.length === 0) return { kind: 'none' }
  // One small slip in a long name is a spelling error. Anything further away is a question, never a guess.
  const close: string[] = []
  for (const s of stations) {
    const names = (SYNONYMS[s.id] ?? []).map(norm)
    const hit = words.some((w) => w.length >= 5 && names.some((p) => distance(w, p) <= 1))
    if (hit) close.push(s.id)
  }
  if (close.length === 1) return { kind: 'ok', id: close[0]! }
  return { kind: 'ask', raw: words.join(' '), options: close.length ? close.slice(0, 3) : nearest(words, 3) }
}

export const toOptions = (ids: string[]): Option[] =>
  ids.flatMap((id) => {
    const s = stations.find((x) => x.id === id)
    return s ? [{ id: s.id, name: s.name }] : []
  })
