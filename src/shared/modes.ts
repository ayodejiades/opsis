import { norm } from './resolve'
import type { Chip, Lang } from './types'

/* What has been reported about each way of travelling, with the source. Opsis does not have stop-level data
   for these yet, and every answer says so. Nothing here is written without a published source. */

export type ModeId = 'brt' | 'rail' | 'ferry' | 'danfo' | 'keke'

type Mode = { keywords: string[]; text: Record<Lang, string>; chips: Chip[] }

const unknownNote: Record<Lang, string> = {
  en: 'Opsis has no stop-by-stop data for this yet.',
  pcm: 'I never get stop-by-stop data for this yet.',
  yo: 'Mi ò tíì ní dátà ibùdókọ̀-sí-ibùdókọ̀ fún èyí.',
}

export const MODES: Record<ModeId, Mode> = {
  brt: {
    keywords: ['brt', 'blue bus', 'blue buses', 'bus', 'free', 'entitled', 'law', 'rights'],
    text: {
      en: 'BRT blue buses have manual ramps and wheelchair signs. Riders report that the ramps often go unused and that boarding platforms are hardly ramped, so some wheelchair users are carried on. The Lagos Special People\'s Law says disabled riders are entitled to free bus travel and priority seats. If you are charged, report it in Opsis.',
      pcm: 'BRT blue buses get manual ramp and wheelchair sign. Riders talk say dem no dey use the ramps well and the platform no get ramp, so dem dey carry some wheelchair users enter. Lagos Special People\'s Law say disabled riders fit ride bus free and get priority seat. If dem collect money from you, report am for Opsis.',
      yo: 'Àwọn ọkọ̀ BRT aláwọ̀ búlúù ní àtẹ̀gùn ọwọ́ àti àmì kẹ̀kẹ́ arọ. Àwọn arìnrìn-àjò ròyìn pé a kì í sábà lo àtẹ̀gùn náà, àti pé ibùdó ìgbókọ̀ kò ní ojú ọ̀nà tó rọ̀. Òfin Special People\'s ti Èkó sọ pé àwọn ènìyàn tó ní àìlera ní ẹ̀tọ́ sí ìrìn ọkọ̀ ọ̀fẹ́ àti ìjókòó àkọ́kọ́. Tí wọ́n bá gba owó lọ́wọ́ rẹ, ròyìn rẹ̀ nínú Opsis.',
    },
    chips: [
      { id: 'mode.brt.punch', label: 'BRT ramps and platforms, as reported', source: 'Punch, 11 Sep 2021' },
      { id: 'mode.brt.law', label: 'Free bus travel for disabled riders', source: 'Lagos Special People\'s Law 2011, as quoted by Punch, 11 Sep 2021' },
    ],
  },
  rail: {
    keywords: ['train', 'rail', 'blue line', 'red line', 'metro', 'mile 2 marina'],
    text: {
      en: 'The Blue Line is reported to have lifts and audio-visual announcements, and wheelchair users can ride it. The Red Line is reported to have a wide gap at the platform, steps without handrails and no lift. Getting to the stations is the hard part: walkways and drains.',
      pcm: 'Dem talk say Blue Line get lift and sound and screen announcement, and wheelchair users fit ride am. Dem talk say Red Line get wide gap for platform, step wey no get handrail and no lift. To reach the station na the hard part: the walkway and drain.',
      yo: 'A ròyìn pé Blue Line ní ẹ̀rọ àgbéga àti ìkéde ohùn àti ojú, àwọn tó ń lo kẹ̀kẹ́ arọ sì lè wọ̀ ọ́. A ròyìn pé Red Line ní àlàfo gbígbòòrò ní ibùdó, àtẹ̀gùn tí kò ní ọwọ́ ìdìmú àti pé kò ní ẹ̀rọ àgbéga. Ṣíṣe dé ibùdó ni apá tó le: ojú ọ̀nà àti kòtò.',
    },
    chips: [{ id: 'mode.rail', label: 'Blue Line and Red Line access, as reported', source: 'Equality Reporters, 8 Nov 2024' }],
  },
  ferry: {
    keywords: ['ferry', 'boat', 'jetty', 'lagferry', 'water', 'waterway', 'ọkọ̀ ojú omi', 'oko oju omi'],
    text: {
      en: 'Opsis found no published information on step-free boarding at Lagos ferry terminals. Lagos runs many ferry routes, and Mile 2 and CMS Marina connect ferry, rail and BRT on one Cowry card. Ask LAGFERRY about boarding help before you travel.',
      pcm: 'I no see any published information about step-free boarding for Lagos ferry terminal. Lagos get plenty ferry routes, and Mile 2 and CMS Marina join ferry, rail and BRT for one Cowry card. Ask LAGFERRY about boarding help before you travel.',
      yo: 'Opsis kò rí ìròyìn kankan tí a tẹ̀ jáde lórí wíwọ ọkọ̀ ojú omi láìsí àtẹ̀gùn ní àwọn ibùdókọ̀ ojú omi Èkó. Èkó ní ọ̀nà ọkọ̀ ojú omi púpọ̀, Mile 2 àti CMS Marina sì so ọkọ̀ ojú omi, ọkọ̀ ojú irin àti BRT pọ̀ lórí káàdì Cowry kan. Béèrè lọ́wọ́ LAGFERRY nípa ìrànlọ́wọ́ wíwọkọ̀ kí o tó rìn.',
    },
    chips: [
      { id: 'mode.ferry.none', label: 'Ferry access: no published data found', source: 'Searched LAGFERRY and news, 20 Dec 2026' },
      { id: 'mode.ferry.network', label: 'Ferry, rail and BRT link at Mile 2 and CMS', source: 'LAGFERRY' },
    ],
  },
  danfo: {
    keywords: ['danfo', 'molue', 'yellow bus', 'korope', 'minibus'],
    text: {
      en: 'Danfo buses have no ramps. Riders with disabilities report that drivers are impatient and do not wait for them to board or get down. Danfos carry the most trips in Lagos, so this matters.',
      pcm: 'Danfo no get ramp. Riders wey get disability talk say drivers no get patience and dem no dey wait make dem enter or come down. Danfo dey carry the most trips for Lagos, so e matter.',
      yo: 'Àwọn ọkọ̀ danfo kò ní àtẹ̀gùn ọkọ̀. Àwọn arìnrìn-àjò tó ní àìlera ròyìn pé àwọn awakọ̀ kì í ní sùúrù, wọn kì í dúró kí wọ́n wọkọ̀ tàbí sọ̀kalẹ̀. Danfo ni ó ń gbé àwọn ìrìn àjò tó pọ̀ jù ní Èkó, nítorí náà ó ṣe pàtàkì.',
    },
    chips: [{ id: 'mode.danfo', label: 'Danfo access, as reported', source: 'SARChI Inclusive Cities, UKZN, 7 Nov 2022' }],
  },
  keke: {
    keywords: ['keke', 'okada', 'tricycle', 'motorcycle', 'bike', 'napep'],
    text: {
      en: 'Keke and okada can suit blind and deaf riders because they collect and drop you at your door. A wheelchair cannot be stored on them. Lagos restricts both in many areas.',
      pcm: 'Keke and okada fit work for blind and deaf riders because dem dey pick you and drop you for your door. Wheelchair no get where to dey on top dem. Lagos don restrict both for plenty areas.',
      yo: 'Keke àti okada lè bá àwọn afọ́jú àti adití mu nítorí pé wọ́n ń gbé ọ àti sọ̀ ọ́ kalẹ̀ ní ẹnu ọ̀nà rẹ. A kò lè gbé kẹ̀kẹ́ arọ sórí wọn. Èkó ti ká àwọn méjèèjì mọ́ ní ọ̀pọ̀ agbègbè.',
    },
    chips: [
      { id: 'mode.keke', label: 'Keke and okada for disabled riders, as reported', source: 'Al Jazeera, 30 Mar 2022' },
      { id: 'mode.keke.ban', label: 'Restricted in many areas', source: 'The Guardian, 15 Feb 2020' },
    ],
  },
}

const HELP_EN = ['ramp', 'accessible', 'access', 'wheelchair', 'disabled', 'disability', 'blind', 'deaf', 'can i', 'how do i']

/** Which way of travelling the message asks about, when it names no station. */
export function matchMode(text: string): ModeId | null {
  const flat = ` ${norm(text)} `
  for (const id of ['rail', 'ferry', 'danfo', 'keke', 'brt'] as const) {
    if (MODES[id].keywords.some((k) => flat.includes(` ${norm(k)} `))) return id
  }
  void HELP_EN
  return null
}

export function modeAnswer(id: ModeId, lang: Lang): { text: string; chips: Chip[] } {
  const m = MODES[id]
  return { text: `${m.text[lang]}\n${unknownNote[lang]}`, chips: m.chips }
}
