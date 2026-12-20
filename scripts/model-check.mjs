// Runs three fixed prompts through each candidate model using the real phrase step, and writes evidence/model-check.md.
// Usage: node scripts/model-check.mjs <bundled ai.mjs>. The key is read from a file and never printed.
import { readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'

const { ask } = await import(process.argv[2])
const key = readFileSync(`${homedir()}/.config/opsis/openrouter_key`, 'utf8').trim()
const models = process.argv.slice(3)
const prompts = [
  { name: 'Pidgin, wheelchair user, Ojota gap', text: 'Wetin be fare from Mile 12 to Ojota?', lang: 'pcm', need: 'wheelchair' },
  { name: 'Yoruba, no particular need', text: 'Owó ọkọ̀ láti Ikorodu sí Maryland?', lang: 'yo', need: 'none' },
  { name: 'Yoruba, blind rider, listed fare', text: 'Mo fẹ́ lọ láti Ikorodu sí TBS', lang: 'yo', need: 'blind_low_vision' },
]
let md = '# Model check\n\nThree fixed prompts through the real phrase step (facts in, reply out, numbers verified). Run on 20 Dec 2026. "template" means the model failed, was rate limited, or its reply was rejected (a number not in the facts, or a required fact or unmapped station left out), so the hand-written answer was used. Yoruba is run here with the model enabled for evidence; in the app Yoruba uses the hand-written templates because of what this file shows.\n'
for (const model of models) {
  md += `\n## ${model}\n`
  for (const p of prompts) {
    const t0 = Date.now()
    const out = await ask({ OPENROUTER_API_KEY: key, MODELS: model, YORUBA_MODEL: '1' }, { text: p.text, lang: p.lang, need: p.need })
    if (out.rejectedReply) console.error('REJECTED:', out.rejectedReply)
    md += `\n**${p.name}** (${Date.now() - t0} ms, via ${out.answer.via}${out.rejected ? ', reply rejected by number check' : ''})\n\n> ${p.text}\n\n${out.answer.text.split('\n').map((l) => `    ${l}`).join('\n')}\n`
  }
}
writeFileSync('evidence/model-check.md', md)
console.log(md)
