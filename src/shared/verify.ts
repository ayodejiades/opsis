const WORD_VALUES: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30,
  forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
}

/** "one thousand five hundred" -> 1500. Returns null when the words do not form a number. */
export function wordsToNumber(words: string[]): number | null {
  let total = 0
  let current = 0
  let seen = false
  for (const w of words) {
    if (w === 'and') continue
    if (w in WORD_VALUES) {
      current += WORD_VALUES[w]!
      seen = true
    } else if (w === 'hundred') {
      current = (current || 1) * 100
      seen = true
    } else if (w === 'thousand') {
      total += (current || 1) * 1000
      current = 0
      seen = true
    } else return null
  }
  return seen ? total + current : null
}

const UNIT = '(?:naira|percent|per\\s*cent|metres?|meters?|m\\b)'
const WORDS = Object.keys(WORD_VALUES).concat(['hundred', 'thousand'])
const WORD_RUN = new RegExp(`\\b((?:(?:${WORDS.join('|')})(?:[-\\s]+(?:and\\s+)?)?)+)\\s*${UNIT}`, 'gi')

/** Every number in a reply: digits, "N1000", "₦1,000", "1k", and spelled-out amounts before naira, percent or metres. */
export function extractNumbers(text: string): number[] {
  const out: number[] = []
  for (const m of text.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(k\b)?/gi)) {
    const raw = Number(m[1]!.replace(/,/g, ''))
    if (Number.isNaN(raw)) continue
    out.push(m[2] ? raw * 1000 : raw)
  }
  for (const m of text.matchAll(WORD_RUN)) {
    const v = wordsToNumber(m[1]!.toLowerCase().split(/[-\s]+/).filter(Boolean))
    if (v !== null) out.push(v)
  }
  return out
}

export type Verdict = { ok: true } | { ok: false; unexpected: number[] }

/** Passes only when every number in the reply is in the facts. A single stray number rejects the whole reply. */
export function verifyNumbers(reply: string, allowed: ReadonlySet<number>): Verdict {
  const unexpected = extractNumbers(reply).filter((n) => !allowed.has(n))
  return unexpected.length === 0 ? { ok: true } : { ok: false, unexpected }
}

/** A reply may not drop a fact the rider needs: every required number and every unmapped station name must appear. */
export function verifyComplete(reply: string, required: readonly number[], names: readonly string[]): boolean {
  const have = new Set(extractNumbers(reply))
  const flat = reply.toLowerCase()
  return required.every((n) => have.has(n)) && names.every((n) => flat.includes(n.toLowerCase()))
}
