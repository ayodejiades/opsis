import data from './stations.json'

export type Station = (typeof data.stations)[number]
export const stations: Station[] = data.stations
export const SNAPSHOT = data.snapshot

export const station = (id: string): Station | undefined => stations.find((s) => s.id === id)

/* LAMATA published adult fares, naira, effective 2 March 2026. Only listed pairs.
   Source: punchng.com/full-list-lagos-releases-new-brt-fares-after-13-increase */
const FARES: Record<string, number> = {
  'ikorodu:mile12': 450,
  'ikorodu:ketu': 570,
  'ikorodu:ojota': 570,
  'ikorodu:maryland': 570,
  'ikorodu:fadeyi': 680,
  'ikorodu:barracks': 910,
  'ikorodu:tbs': 960,
  'ketu:tbs': 680,
  'mile12:tbs': 690,
}

export const fare = (a: string, b: string): number | null => FARES[`${a}:${b}`] ?? FARES[`${b}:${a}`] ?? null

export const MINIMUM_WAGE = 70000
export const WORK_DAYS = 22

/** Share of the monthly minimum wage spent on a daily return trip, as a whole percentage. */
export const wageShare = (oneWay: number): number => Math.round((oneWay * 2 * WORK_DAYS * 100) / MINIMUM_WAGE)

export type Access = 'near' | 'far' | 'unknown'

/** Over this straight line distance, people tend to be left crossing at grade. A screening value. */
export const FAR_METRES = 300

export const access = (s: Station): Access =>
  s.footbridgeM === null ? 'unknown' : s.footbridgeM <= FAR_METRES ? 'near' : 'far'
