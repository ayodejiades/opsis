// Screenshots every route at five widths, flags horizontal overflow, and runs axe-core. Usage: node scripts/audit.mjs [baseUrl]
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'

const base = process.argv[2] ?? 'http://localhost:8787'
const axeSource = readFileSync('node_modules/axe-core/axe.min.js', 'utf8')
const routes = ['/', '/signin', '/signup', '/app', '/app/trips', '/app/report', '/app/settings', '/privacy', '/stations/maryland', '/nope']
const widths = [320, 360, 414, 768, 1280]
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
let problems = 0
for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 800 } })
  const page = await ctx.newPage()
  for (const r of routes) {
    await page.goto(base + r, { waitUntil: 'networkidle' })
    if (r === '/app') {
      await page.getByRole('button', { name: 'I dey use wheelchair. Mile 12 to Ojota' }).click()
      await page.waitForSelector('.bubble.bot')
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    if (overflow > 0) { console.log(`OVERFLOW ${w}px ${r}: ${overflow}px`); problems++ }
    if (w === 360 || w === 1280 || (w === 320 && r === '/app')) await page.screenshot({ path: `evidence/screens/${w}${r.replace(/\//g, '_') || '_home'}.png`, fullPage: r !== '/app' })
    if (w === 360) {
      await page.evaluate(axeSource)
      const res = await page.evaluate(async () => await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag22aa', 'best-practice'] }))
      for (const v of res.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical')) {
        console.log(`AXE ${v.impact} ${r}: ${v.id} (${v.nodes.length}) ${v.nodes[0].target.join(' ')}`)
        problems++
      }
    }
  }
  await ctx.close()
}
await browser.close()
console.log(problems ? `${problems} problems` : 'audit clean')
