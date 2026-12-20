# Opsis

Opsis is a trip assistant for Lagos BRT riders. You ask it in English, Nigerian Pidgin or Yorùbá, by typing or by voice. It tells you the listed fare, what that fare costs against the minimum wage, and whether each end of your trip has a mapped footbridge or road crossing. It is built first for disabled riders: wheelchair users, blind and low-vision riders, deaf and hard-of-hearing riders, and people who cannot read well.

Opsis is Greek for "sight". It starts with the Ikorodu BRT line and is meant for every way of getting around Lagos. Its one rule is that it never invents a fact. Every number in an answer comes from the fare list or the map, and when the data has a gap, Opsis says so in the rider's language.

- Live app: https://opsis.ayodejiadesegun20.workers.dev
- Built for Zura Hack: Beta Edition (Social impact track, also fits AI and agents)

## How it works

```
rider text or voice
      |
 understand      language, needs, two stations        (TypeScript rules; model only phrases)
      |
 resolve         synonyms + one-typo match; unknown names become a question, never a guess
      |
 compute facts   fare, share of minimum wage, footbridge and crossing distances, plus explicit unknowns
      |
 phrase          free OpenRouter model writes the answer in the rider's language from those facts only
      |
 verify          every number in the reply must be in the facts, or the reply is thrown away
      |
 template        hand-written answer in all three languages, used when the model fails, is slow (8 s), or is off
```

The model never sees a number it may not use, and its reply is checked by code before the rider sees it. The browser runs the same resolve, facts and template code, so fare and crossing questions still work offline. A hard-coded check puts the Lagos emergency numbers (112 and 767) first when a message mentions danger. Messages are limited to 500 characters and rate limited per user and per network.

Shown under each answer are "Where this comes from" chips, and gaps appear as dashed "not mapped" chips.

## What is in it

- Landing page with a live example in three languages, and a no-account path into the assistant
- Sign up, sign in and a one-tap demo account (PBKDF2-SHA256, 100,000 iterations, per-user salt; sessions are hashed in D1 and sent in an HttpOnly cookie)
- Assistant with text, voice input, read-aloud, source chips, "which station did you mean" buttons and Save this trip
- Voice: browser speech synthesis for English and Pidgin; Yorùbá read-aloud runs on the phone with Xenova/mms-tts-yor (Transformers.js), downloaded once when first needed. Voice input uses the browser's speech recognition where it exists, and a recording sent to a speech-capable model where it does not.
- Saved trips, problem reports and a public per-station board of counts for the last 30 days, marked as reported by riders and not verified
- Settings: language, needs, three text sizes, high contrast, reduced motion, auto-play, voice speed; delete account
- Offline shell and local answers
- Every flow (auth, assistant turn, voice model load, report form, connectivity) is an explicit typed state machine in `src/client/machines.ts`, with unit tests including illegal events

## Run it

```bash
npm install
npm run db:local          # apply migrations to a local D1
npm run build
npx wrangler dev --local  # app and API on http://localhost:8787
npm run check             # typecheck, colour-token and emoji checks, tests
```

For the AI phrasing, put an OpenRouter key in `.dev.vars` as `OPENROUTER_API_KEY=...` (gitignored). Without a key, or with `DEMO_MODE=1`, Opsis answers from the hand-written templates.

Deploy: `npm run db:remote && npm run deploy`, then `npx wrangler secret put OPENROUTER_API_KEY`.

## Data limits

- Fares are the LAMATA published adult fares effective 2 March 2026, and only the pairs LAMATA lists. Other pairs get "not listed".
- Distances come from an OpenStreetMap snapshot taken 13 December 2026 and are straight lines, not walking routes. They are a screening value, not a survey.
- Ojota has a published fare but no mapped stop in the snapshot, so Opsis says it does not know.
- Opsis has no ramp or lift data and never claims a stop is step-free.
- No site survey and no rider testing has been done yet.

## Credits

Opsis grows out of SafeStep Lagos, built 12 to 13 Dec 2026 by Team Discreet (Demilade Ayeku, Ayodeji Adesegun, Michael Omijie). The assistant, accounts, voice and reporting were built on 20 Dec 2026. The first commit in this repository is the SafeStep code as it stood, so the history shows what came before.

- Map data: OpenStreetMap contributors, ODbL
- Fares: LAMATA, as reported by Punch
- Font: Atkinson Hyperlegible Next, SIL Open Font License
- Yorùbá voice: Xenova/mms-tts-yor (Meta MMS-TTS, CC-BY-NC 4.0, non-commercial use)
- Models through OpenRouter
- We used AI tools to help build this.
