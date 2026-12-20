# Decisions

- Understanding the question is done by code (language, need, station, emergency, injection), not by a model. A model can mislabel a station, and a wrong station gives a wrong answer.
- Code computes every number and fact. The model only phrases them, and code rejects a reply that adds a number or drops a required fact. Rejected replies fall back to templates.
- Yoruba answers use templates only. In `evidence/model-check.md` every free model invented Yoruba words.
- The model chain is two free Gemma models, then a paid Gemma at about $0.056 per million input tokens. GLM was dropped because it spends its tokens on reasoning and returns empty text.
- Ambiguous names (CMS, Marina) become a question, never a guess. Unknown names become a question too.
- "I do not know" is an answer. Ojota has no mapped stop, so Opsis says so.
- Opsis leads with access (crossings, ramps, lifts), not fares. Fares stay as a secondary line.
- Other ways of travelling (rail, ferry, danfo, keke, BRT rights) answer from published reports, each with its source and date. Where no source exists (ferry boarding), Opsis says it found none. It never invents stop-level facts.
- A news report about a ramp (Ojota) is shown as reported and not checked.
- Rider reports appear in answers as counted facts, marked not verified.
- Yoruba voice runs in the browser (Transformers.js, loaded from a CDN at use). It avoids a paid speech API and keeps audio on the device.
- Passwords use PBKDF2-SHA256 at 100,000 iterations, the most Workers allow without native Argon2. Sessions are hashed in D1.
- Rate limits sit in D1 so they hold across Worker instances.
