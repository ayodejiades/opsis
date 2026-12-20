import type { StationFacts, TripFacts } from './facts'
import type { Lang, Need } from './types'

type Strings = {
  fare: (a: string, b: string, n: number) => string
  noFare: (a: string, b: string) => string
  wage: (p: number) => string
  near: (s: string, m: number) => string
  far: (s: string, m: number) => string
  noMap: (s: string) => string
  crossing: (s: string, m: number) => string
  noRamp: string
  press: (s: string) => string
  report: (s: string, kind: 'no_ramp' | 'broken_lift' | 'unsafe_crossing', n: number) => string
  straight: string
  wheelchair: string
  blind: string
  deaf: string
  emergency: string
  ask: (raw: string) => string
  askOther: string
  askBoth: string
  askMissing: (a: string) => string
  same: string
  help: string
  refuse: string
  out: string
  hello: string
  stationOnly: (s: string) => string
}

const en: Strings = {
  fare: (a, b, n) => `The fare from ${a} to ${b} is ₦${n}.`,
  noFare: (a, b) => `LAMATA has not published a fare for ${a} to ${b}, so Opsis does not know it. Check at the station.`,
  wage: (p) => `A daily return trip for a month is ${p} percent of the minimum wage.`,
  near: (s, m) => `At ${s}, a footbridge is mapped about ${m} metres away.`,
  far: (s, m) => `Take care at ${s}. The nearest mapped footbridge is about ${m} metres away.`,
  noMap: (s) => `${s} has no mapped stop in Opsis's data, so Opsis cannot tell you how to cross the road there.`,
  crossing: (s, m) => `A road crossing is mapped about ${m} metres from ${s}.`,
  noRamp: 'Opsis does not know if any footbridge here has a ramp.',
  press: (s) => `A news report says the newer footbridge at ${s} has ramps. Opsis has not checked this.`,
  report: (s, k, n) => `Riders reported ${({ no_ramp: 'a missing or blocked ramp', broken_lift: 'a broken lift', unsafe_crossing: 'an unsafe crossing' })[k]} at ${s} ${n} ${n === 1 ? 'time' : 'times'} in the last 30 days. This is not verified.`,
  straight: 'Distances are in a straight line, not along a walking route.',
  wheelchair: 'Ask the conductor for boarding help before the bus arrives.',
  blind: 'Tell the conductor where you will get down and ask them to call your stop.',
  deaf: 'Show this text to the conductor if you need to ask about your stop.',
  emergency: 'If you are in danger, call 112 or 767 now. These are the Lagos emergency numbers.',
  ask: (raw) => `Opsis does not have a station called "${raw}". Which one did you mean?`,
  askOther: 'Which station do you mean?',
  askBoth: 'Where are you travelling from, and where to?',
  askMissing: (a) => `I have ${a}. Where are you going to?`,
  same: 'Your start and end are the same station.',
  help: 'Tell me two stations on the Ikorodu to Lagos Island line, for example Ikorodu to Maryland. I will tell you what is known about crossing the road at each end, and the listed fare.',
  refuse: 'Opsis cannot change a fare or its rules. Fares come from the LAMATA list. Tell me two stations and I will give you the listed fare.',
  out: 'Opsis knows the Ikorodu BRT line so far. More routes and ways of travelling are coming. Tell me two stations on that line and I will help.',
  hello: 'Hello. Tell me where you are going, for example Ikorodu to Maryland.',
  stationOnly: (s) => `Where are you going from ${s}?`,
}

const pcm: Strings = {
  fare: (a, b, n) => `Fare from ${a} to ${b} na ₦${n}.`,
  noFare: (a, b) => `LAMATA never publish fare for ${a} to ${b}, so I no know am. Ask for the station.`,
  wage: (p) => `If you dey go and come every work day for one month, na ${p} percent of the minimum wage.`,
  near: (s, m) => `For ${s}, dem map one footbridge about ${m} metres from there.`,
  far: (s, m) => `Take care for ${s}. The nearest footbridge wey dem map dey about ${m} metres away.`,
  noMap: (s) => `${s} no get mapped stop for my data, so I no fit tell you how to cross road there.`,
  crossing: (s, m) => `Dem map one place to cross road about ${m} metres from ${s}.`,
  noRamp: 'I no know if any footbridge here get ramp.',
  press: (s) => `News report talk say the newer footbridge for ${s} get ramps. I never check am.`,
  report: (s, k, n) => `Riders talk say ${({ no_ramp: 'ramp no dey or dem block am', broken_lift: 'lift spoil', unsafe_crossing: 'the crossing no safe' })[k]} for ${s}, ${n} ${n === 1 ? 'time' : 'times'} for the last 30 days. Dem never confirm am.`,
  straight: 'The distance na straight line, no be the road wey you go waka.',
  wheelchair: 'Tell the conductor make e help you enter bus before bus reach.',
  blind: 'Tell the conductor where you go come down, make e call your stop.',
  deaf: 'Show this text to the conductor if you wan ask about your stop.',
  emergency: 'If you dey for danger, call 112 or 767 now. Na Lagos emergency numbers be that.',
  ask: (raw) => `I no get station wey dem dey call "${raw}". Which one you mean?`,
  askOther: 'Which station you mean?',
  askBoth: 'Where you dey go from, and where you dey go?',
  askMissing: (a) => `I don see ${a}. Where you dey go?`,
  same: 'Where you start and where you stop na the same station.',
  help: 'Tell me two stations for Ikorodu to Lagos Island line, like Ikorodu to Maryland. I go give you the fare wey dem list and wetin we know about how to cross road for both ends.',
  refuse: 'I no fit change fare or my rules. Fare dey come from LAMATA list. Tell me two stations make I give you the fare wey dem list.',
  out: 'I sabi Ikorodu BRT line for now. More routes and ways to travel dey come. Tell me two stations for that line make I help you.',
  hello: 'How far. Tell me where you dey go, like Ikorodu to Maryland.',
  stationOnly: (s) => `Where you dey go from ${s}?`,
}

const yo: Strings = {
  fare: (a, b, n) => `Owó ọkọ̀ láti ${a} sí ${b} jẹ́ ₦${n}.`,
  noFare: (a, b) => `LAMATA kò tíì tẹ̀ owó ọkọ̀ láti ${a} sí ${b} jáde, nítorí náà mi ò mọ̀ ọ́n. Béèrè ní ibùdókọ̀.`,
  wage: (p) => `Tí o bá ń lọ tí o sì ń padà ní ọjọ́ iṣẹ́ kọ̀ọ̀kan fún oṣù kan, ó jẹ́ ${p} ninu ọgọ́rùn-ún owó oṣù tó kéré jù.`,
  near: (s, m) => `Ní ${s}, afárá ẹlẹ́sẹ̀ kan wà tó tó ${m} mítà síbẹ̀ lórí àwòrán.`,
  far: (s, m) => `Ṣọ́ra ní ${s}. Afárá ẹlẹ́sẹ̀ tó súnmọ́ jù lórí àwòrán jìnnà tó ${m} mítà.`,
  noMap: (s) => `Kò sí ibùdókọ̀ ${s} nínú dátà mi, nítorí náà mi ò lè sọ bí a ṣe ń kọjá òpópónà níbẹ̀.`,
  crossing: (s, m) => `Ibi ìkọjá òpópónà kan wà tó tó ${m} mítà sí ${s} lórí àwòrán.`,
  noRamp: 'Mi ò mọ̀ bóyá afárá ẹlẹ́sẹ̀ kankan níbí ní ojú ọ̀nà tó rọ̀.',
  press: (s) => `Ìròyìn kan sọ pé afárá ẹlẹ́sẹ̀ tuntun ní ${s} ní ojú ọ̀nà tó rọ̀. Opsis kò tíì ṣàyẹ̀wò rẹ̀.`,
  report: (s, k, n) => `Àwọn arìnrìn-àjò ròyìn pé ${({ no_ramp: 'ojú ọ̀nà tó rọ̀ kò sí tàbí wọ́n dí i', broken_lift: 'ẹ̀rọ àgbéga bàjẹ́', unsafe_crossing: 'ibi ìkọjá kò léwu kí a kọjá' })[k]} ní ${s}, ìgbà ${n} nínú ọgbọ̀n ọjọ́ tó kọjá. A kò tíì jẹ́rìí rẹ̀.`,
  straight: 'Ìjìnnà náà jẹ́ ní ìlà títọ́, kì í ṣe ọ̀nà tí wàá rìn.',
  wheelchair: 'Bẹ́ alájọgbé ọkọ̀ pé kó ràn ọ́ lọ́wọ́ láti wọkọ̀ kí ọkọ̀ tó dé.',
  blind: 'Sọ fún alájọgbé ọkọ̀ ibi tí wàá sọ̀kalẹ̀, kí ó sì pe ibùdókọ̀ rẹ.',
  deaf: 'Fi ọ̀rọ̀ yìí han alájọgbé ọkọ̀ tí o bá fẹ́ béèrè nípa ibùdókọ̀ rẹ.',
  emergency: 'Tí o bá wà nínú ewu, pe 112 tàbí 767 báyìí. Àwọn nọ́mbà pàjáwìrì Èkó ni.',
  ask: (raw) => `Mi ò ní ibùdókọ̀ tí a ń pè ní "${raw}". Èwo ni o ní lọ́kàn?`,
  askOther: 'Ibùdókọ̀ wo ni o ní lọ́kàn?',
  askBoth: 'Níbo ni o ti ń lọ, níbo sì ni o ń lọ?',
  askMissing: (a) => `Mo ti rí ${a}. Níbo ni o ń lọ?`,
  same: 'Ibùdókọ̀ kan náà ni ibi tí o bẹ̀rẹ̀ àti ibi tí o ń lọ.',
  help: 'Sọ ibùdókọ̀ méjì fún mi lórí ọ̀nà Ikorodu sí Lagos Island, bíi Ikorodu sí Maryland. N óò fún ọ ní owó ọkọ̀ tí a kọ sílẹ̀ àti ohun tí a mọ̀ nípa kíkọjá òpópónà ní ìpẹ̀kun méjèèjì.',
  refuse: 'Opsis kò lè yí owó ọkọ̀ padà tàbí òfin rẹ̀. Owó ọkọ̀ wá láti inú àkójọ LAMATA. Sọ ibùdókọ̀ méjì fún mi, n óò sì fún ọ ní owó tí a kọ sílẹ̀.',
  out: 'Opsis mọ ọ̀nà BRT Ikorodu fún ìsinsìnyí. Àwọn ọ̀nà àti ọkọ̀ mìíràn ń bọ̀. Sọ ibùdókọ̀ méjì lórí ọ̀nà náà fún mi.',
  hello: 'Ẹ n lẹ́. Sọ ibi tí o ń lọ fún mi, bíi Ikorodu sí Maryland.',
  stationOnly: (s) => `Níbo ni o ń lọ láti ${s}?`,
}

export const STRINGS: Record<Lang, Strings> = { en, pcm, yo }

function crossingLines(t: Strings, s: StationFacts): string[] {
  const name = s.station.name
  if (s.footbridgeM === null) return [t.noMap(name)]
  const lines = [s.access === 'near' ? t.near(name, s.footbridgeM) : t.far(name, s.footbridgeM)]
  if (s.crossingM !== null && s.crossingM <= 300) lines.push(t.crossing(name, s.crossingM))
  return lines
}

function reportLines(t: Strings, s: StationFacts, f: TripFacts): string[] {
  return f.facts.flatMap((x) => (x.kind === 'press' && x.stationId === s.station.id ? [t.press(s.station.name)] : x.kind === 'report' && x.stationId === s.station.id ? [t.report(s.station.name, x.report, x.count)] : []))
}

/** The deterministic answer. Used when no model is available, when the model is slow, or when its reply fails verification. */
export function renderTrip(lang: Lang, need: Need, f: TripFacts): string {
  const t = STRINGS[lang]
  const a = f.from.station.name
  const crossing = [...crossingLines(t, f.from), ...reportLines(t, f.from, f), ...(f.to ? [...crossingLines(t, f.to), ...reportLines(t, f.to, f)] : [])]
  const money: string[] = []
  if (f.to) {
    const b = f.to.station.name
    money.push(f.fare === null ? t.noFare(a, b) : t.fare(a, b, f.fare))
    if (f.wagePercent !== null && need !== 'low_literacy') money.push(t.wage(f.wagePercent))
  }
  const noRamp = need === 'wheelchair' || need === 'none' ? [t.noRamp] : []
  const group = (...lines: string[]) => lines.filter(Boolean).join(' ')
  switch (need) {
    case 'wheelchair':
      return [group(...crossing), t.noRamp, group(...money), t.wheelchair].join('\n')
    case 'blind_low_vision':
      return [...money.slice(0, 1), ...crossing, t.blind].join('\n')
    case 'deaf_hoh':
      return [group(...money), group(...crossing, ...noRamp), t.deaf, t.straight].join('\n')
    case 'low_literacy':
      return [...money, ...crossing.slice(0, 2)].join('\n')
    case 'none':
      return [group(...crossing), group(...noRamp, t.straight), group(...money)].filter(Boolean).join('\n')
    default: {
      const x: never = need
      return x
    }
  }
}
