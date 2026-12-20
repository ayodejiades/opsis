export type Lang = 'en' | 'pcm' | 'yo'
export const LANGS: readonly Lang[] = ['en', 'pcm', 'yo']
export const LANG_NAMES: Record<Lang, string> = { en: 'English', pcm: 'Pidgin', yo: 'Yorùbá' }

export type Need = 'none' | 'wheelchair' | 'blind_low_vision' | 'deaf_hoh' | 'low_literacy'
export const NEEDS: readonly Need[] = ['none', 'wheelchair', 'blind_low_vision', 'deaf_hoh', 'low_literacy']

export type Intent = 'fare' | 'crossing' | 'full_trip' | 'station_info' | 'report' | 'smalltalk' | 'out_of_scope'

export type Chip = { id: string; label: string; source: string }

export type Option = { id: string; name: string }

export type Clarify = {
  slot: 'origin' | 'destination'
  /** What the rider typed for that slot, so the screen can quote it. */
  raw: string
  options: Option[]
  /** A station already settled for the other end of the trip. */
  other: string | null
}

export type Answer = {
  lang: Lang
  text: string
  clarify: Clarify | null
  chips: Chip[]
  trip: { from: string; to: string } | null
  emergency: boolean
  via: 'model' | 'template'
}

export type Settings = {
  lang: Lang
  need: Need
  textSize: 0 | 1 | 2
  contrast: boolean
  reduceMotion: boolean
  autoplay: boolean
  voiceRate: number
}

export const DEFAULT_SETTINGS: Settings = {
  lang: 'en',
  need: 'none',
  textSize: 1,
  contrast: false,
  reduceMotion: false,
  autoplay: false,
  voiceRate: 1,
}

export const REPORT_KINDS = ['no_ramp', 'broken_lift', 'unsafe_crossing', 'overcharging', 'rude_treatment', 'other'] as const
export type ReportKind = (typeof REPORT_KINDS)[number]

export const REPORT_LABELS: Record<ReportKind, string> = {
  no_ramp: 'No ramp, or a blocked ramp',
  broken_lift: 'Broken lift',
  unsafe_crossing: 'Unsafe crossing',
  overcharging: 'Overcharging',
  rude_treatment: 'Rude treatment',
  other: 'Something else',
}

export function assertNever(x: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(x)}`)
}
