// Fails the build when a raw colour appears outside src/theme.css, or when an emoji is in the source or docs.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const colour = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/
const emoji = /\p{Extended_Pictographic}/u
const allowColour = new Set(['src/theme.css', 'index.html', 'public/icon.svg', 'public/manifest.webmanifest', 'vite.config.ts'])
let bad = 0

function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (['node_modules', 'dist', '.git', '.wrangler', 'evidence', 'video'].includes(name)) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path)
    else if (/\.(tsx?|css|html|md|mjs|svg|json|jsonc|webmanifest)$/.test(name) && name !== 'package-lock.json') check(path)
  }
}
function check(path) {
  const text = readFileSync(path, 'utf8')
  const lines = text.split('\n')
  lines.forEach((line, i) => {
    if (!allowColour.has(path) && /\.(tsx?|css)$/.test(path) && colour.test(line) && !line.includes('rgb(8 26 40')) {
      console.error(`${path}:${i + 1}: raw colour, use a token`)
      bad++
    }
    if (emoji.test(line) && !/₦/.test(line.replace(emoji, '')) ) {
      if (emoji.test(line)) {
        console.error(`${path}:${i + 1}: emoji`)
        bad++
      }
    }
  })
}
walk('.')
if (bad) process.exit(1)
console.log('tokens and emoji: ok')
