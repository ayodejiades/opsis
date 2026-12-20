# Opsis: getting around Lagos, built first for disabled riders

Track: Social impact (also AI and agents). Live: https://opsis.ayodejiadesegun20.workers.dev. Code: https://github.com/ayodejiades/opsis

## The problem
Wheelchair users in Lagos describe ramps they cannot use ([FIJ](https://fij.ng/article/freedom-on-wheels-how-lagos-stands-between-wheelchair-users-and-accessibility)). Many footbridges are blocked or unused, so people cross highways at road level ([Punch](https://punchng.com/deadly-crossings-how-declining-footbridge-use-turns-highways-into-killing-fields)). Before a trip, a rider cannot learn whether either end has a safe way across. Fares weigh too: Ikorodu to TBS costs ₦960 since 2 March 2026 ([LAMATA list via Punch](https://punchng.com/full-list-lagos-releases-new-brt-fares-after-13-increase)).

## What Opsis does
Trip planners such as Lara.ng give routes and fares, in English. Opsis adds what they do not: whether you can get through, in your language. It starts with the Ikorodu BRT line and is meant for every way of getting around Lagos.

Ask by typing or voice, in English, Pidgin or Yorùbá: "I use a wheelchair. Ikorodu to Maryland". Opsis gives the distance to the nearest mapped footbridge and crossing at each end, what riders reported about ramps and lifts, then the listed fare. Answers are read aloud and shown as text. Signed-in riders save trips and report problems. Each station has a public board of 30-day reports, marked not verified.

## How it avoids guessing
Code finds the stations and builds the facts. A model may only phrase them, and code rejects the reply if a number is not in the facts, a fact is missing, or an unmapped station is not named. Then a hand-written answer is shown. Yorùbá always uses hand-written text, because the models invented Yorùbá words in our test (`evidence/model-check.md`). Ojota has a published fare but no mapped stop, so Opsis says it does not know. An unknown station name becomes a question. Danger messages start with 112 and 767.

## Who it is for first
Wheelchair users, blind, deaf and hard-of-hearing riders, and people who find reading hard. What helps them (voice, plain language, honest gaps) helps everyone.

## Next
Test with a disability organisation, add an SMS line, cover more corridors. Ramp and lift data will come from rider reports.

## Limits
Straight-line distances from OpenStreetMap (13 Dec 2026). Fares only for pairs LAMATA lists. No verified ramp data, no rider testing, no site survey. Free models are rate limited, so many answers come from templates.

## Credits
Built on SafeStep Lagos (12 to 13 Dec 2026, Team Discreet: Demilade Ayeku, Ayodeji Adesegun, Michael Omijie); the assistant, accounts, voice and reporting were built on 20 Dec 2026. OpenStreetMap, LAMATA, Atkinson Hyperlegible Next, Xenova/mms-tts-yor (CC-BY-NC 4.0), OpenRouter. We used AI tools to help build this.
