import { accessSentence, fare, station, wageShare } from './transit'
import type { Report } from './reports'

export type Need = 'none' | 'wheelchair' | 'sight'

// Advice only. There is no data on ramps or lifts, so nothing here claims a stop is accessible.
const needLines: Record<Need, string[]> = {
  none: [],
  wheelchair: [
    'We do not know which footbridges here have ramps. Many have stairs only, so check before you travel.',
    'Ask the conductor for boarding help before the bus arrives.',
  ],
  sight: ['Tell the conductor where you will get down and ask them to call your stop.', 'Ask someone to guide you across the road at both ends.'],
}

/** The spoken and written trip guide. One source for screen, voice and text message. */
export function guide(from: string, to: string, reports: Report[] = [], need: Need = 'none'): string[] {
  const a = station(from)
  const b = station(to)
  if (!a || !b) return ['Choose two stations on the list.']
  if (a.id === b.id) return ['Your start and end are the same station.']
  const price = fare(a.id, b.id)
  const lines = [
    `Take the BRT bus from ${a.name} to ${b.name}.`,
    price === null
      ? 'LAMATA has not published a fare for this pair. Check at the station.'
      : `The fare is ${price} naira. A daily return for a month is ${wageShare(price)} percent of the minimum wage.`,
    'Pay with a Cowry card. Do not pay cash.',
    accessSentence(a),
    accessSentence(b),
    ...needLines[need],
  ]
  for (const s of [a, b]) {
    const found = reports.filter((r) => r.station === s.id)
    if (found.length) lines.push(`Riders on this phone reported at ${s.name}: ${[...new Set(found.map((r) => r.kind))].join(', ')}.`)
  }
  return lines
}

const code = (name: string) => name.replaceAll(' ', '').toUpperCase()

/** Answers a short text message, so the same guide can reach a basic phone. */
export function sms(message: string, reports: Report[] = []): string {
  const words = message.trim().toUpperCase().split(/\s+/)
  if (words.length === 3 && words[1] === 'MILE' && words[2] === '12') words.splice(1, 2, 'MILE12')
  if (words.length === 3 && words[0] === 'MILE' && words[1] === '12') words.splice(0, 2, 'MILE12')
  const known = (w: string | undefined) => (w ? station(w.toLowerCase()) : undefined)
  const help = `Send two stations, for example ${code('Ikorodu')} TBS. Or send ACCESS MILE12.`
  if (words[0] === 'ACCESS') {
    const s = known(words.slice(1).join(''))
    return s ? accessSentence(s) : help
  }
  const a = known(words[0])
  const b = known(words[1])
  return words.length === 2 && a && b ? guide(a.id, b.id, reports).join('\n') : help
}
