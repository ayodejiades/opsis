/// <reference types="@cloudflare/workers-types" />
import { Hono, type Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { ask, transcribe, type AiEnv } from './ai'
import { hashPassword, isCommonPassword, newSalt, newToken, sha256, timingSafeEqual, fromHex, toHex } from './crypto'
import { computeFacts, type ReportCounts } from '../shared/facts'
import { station, stations } from '../shared/transit'
import { DEFAULT_SETTINGS, LANGS, NEEDS, REPORT_KINDS, type Lang, type Need, type ReportKind, type Settings } from '../shared/types'

type Env = AiEnv & { DB: D1Database; ASSETS: Fetcher }
type Vars = { userId: string | null }
type C = Context<{ Bindings: Env; Variables: Vars }>

const app = new Hono<{ Bindings: Env; Variables: Vars }>()
const DAY = 86_400
const now = () => Math.floor(Date.now() / 1000)
const COOKIE = 'opsis_session'
const DEMO_EMAIL = 'demo@opsis.invalid'

const bad = (c: C, message: string, status: 400 | 401 | 403 | 404 | 409 | 429 = 400) => c.json({ error: message }, status)
const ip = (c: C) => c.req.header('cf-connecting-ip') ?? 'local'

/** Counts a hit in D1 and says whether the caller is over the limit. Keys hold no user text. */
async function limited(c: C, key: string, limit: number, windowSec: number): Promise<boolean> {
  const t = now()
  const row = await c.env.DB.prepare(
    `INSERT INTO rate_limits (key, win, n) VALUES (?1, ?2, 1)
     ON CONFLICT(key) DO UPDATE SET n = CASE WHEN win < ?2 - ?3 THEN 1 ELSE n + 1 END, win = CASE WHEN win < ?2 - ?3 THEN ?2 ELSE win END
     RETURNING n`,
  )
    .bind(key, t, windowSec)
    .first<{ n: number }>()
  return (row?.n ?? 0) > limit
}

// Origin check on every state-changing request.
app.use('/api/*', async (c, next) => {
  if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
    const origin = c.req.header('origin')
    if (origin && new URL(origin).host !== new URL(c.req.url).host) return bad(c, 'Request blocked.', 403)
  }
  c.set('userId', null)
  const token = getCookie(c, COOKIE)
  if (token) {
    const row = await c.env.DB.prepare('SELECT user_id FROM sessions WHERE token_hash = ? AND expires > ?').bind(await sha256(token), now()).first<{ user_id: string }>()
    if (row) c.set('userId', row.user_id)
  }
  await next()
  c.header('Cache-Control', 'no-store')
})

async function startSession(c: C, userId: string) {
  const token = newToken()
  await c.env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires) VALUES (?, ?, ?)').bind(await sha256(token), userId, now() + 30 * DAY).run()
  await c.env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now()).run()
  c.set('userId', userId)
  setCookie(c, COOKIE, token, { httpOnly: true, secure: new URL(c.req.url).protocol === 'https:', sameSite: 'Lax', path: '/', maxAge: 30 * DAY })
}

type UserRow = { id: string; name: string; demo: number }

async function me(c: C) {
  const id = c.get('userId')
  if (!id) return null
  const u = await c.env.DB.prepare('SELECT id, name, demo FROM users WHERE id = ?').bind(id).first<UserRow>()
  if (!u) return null
  const p = await c.env.DB.prepare('SELECT settings_json FROM profiles WHERE user_id = ?').bind(id).first<{ settings_json: string }>()
  return { user: { name: u.name, demo: u.demo === 1 }, settings: parseSettings(p?.settings_json) }
}

function parseSettings(raw: unknown): Settings {
  let v: Record<string, unknown> = {}
  try {
    if (typeof raw === 'string') v = JSON.parse(raw) as Record<string, unknown>
    else if (raw && typeof raw === 'object') v = raw as Record<string, unknown>
  } catch {
    v = {}
  }
  const d = DEFAULT_SETTINGS
  return {
    lang: LANGS.includes(v.lang as Lang) ? (v.lang as Lang) : d.lang,
    need: NEEDS.includes(v.need as Need) ? (v.need as Need) : d.need,
    textSize: v.textSize === 0 || v.textSize === 1 || v.textSize === 2 ? v.textSize : d.textSize,
    contrast: v.contrast === true,
    reduceMotion: v.reduceMotion === true,
    autoplay: v.autoplay === true,
    voiceRate: typeof v.voiceRate === 'number' ? Math.min(1.5, Math.max(0.6, v.voiceRate)) : d.voiceRate,
  }
}

app.get('/api/health', (c) => c.json({ ok: true }))

app.get('/api/me', async (c) => c.json((await me(c)) ?? { user: null, settings: null }))

app.post('/api/auth/signup', async (c) => {
  if (await limited(c, `signup:${ip(c)}`, 10, 600)) return bad(c, 'Too many attempts. Wait ten minutes and try again.', 429)
  const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null
  const name = String(body?.name ?? '').trim().slice(0, 60)
  const email = String(body?.email ?? '').trim().toLowerCase().slice(0, 120)
  const password = String(body?.password ?? '')
  if (!name) return bad(c, 'Enter your name.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(c, 'Enter an email address like name@example.com.')
  if (password.length < 8) return bad(c, 'Your password needs at least 8 characters.')
  if (isCommonPassword(password)) return bad(c, 'That password is very common. Choose a different one.')
  if (await limited(c, `signup-email:${await sha256(email)}`, 5, 600)) return bad(c, 'Too many attempts. Wait ten minutes and try again.', 429)
  const exists = await c.env.DB.prepare('SELECT 1 FROM users WHERE email = ?').bind(email).first()
  if (exists) return bad(c, 'An account with this email already exists. Sign in instead.', 409)
  const salt = newSalt()
  const id = crypto.randomUUID()
  const settings = parseSettings({ lang: body?.lang, need: body?.need })
  await c.env.DB.batch([
    c.env.DB.prepare('INSERT INTO users (id, email, name, pw_hash, salt, demo, created) VALUES (?, ?, ?, ?, ?, 0, ?)').bind(id, email, name, await hashPassword(password, salt), toHex(salt), now()),
    c.env.DB.prepare('INSERT INTO profiles (user_id, settings_json) VALUES (?, ?)').bind(id, JSON.stringify(settings)),
  ])
  await startSession(c, id)
  return c.json({ user: { name, demo: false }, settings })
})

app.post('/api/auth/signin', async (c) => {
  if (await limited(c, `signin:${ip(c)}`, 20, 600)) return bad(c, 'Too many attempts. Wait ten minutes and try again.', 429)
  const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null
  const email = String(body?.email ?? '').trim().toLowerCase().slice(0, 120)
  const password = String(body?.password ?? '')
  if (!email || !password) return bad(c, 'Enter your email and password.')
  if (await limited(c, `signin-email:${await sha256(email)}`, 8, 600)) return bad(c, 'Too many attempts for this email. Wait ten minutes and try again.', 429)
  const u = await c.env.DB.prepare('SELECT id, pw_hash, salt, demo FROM users WHERE email = ?').bind(email).first<{ id: string; pw_hash: string; salt: string; demo: number }>()
  const candidate = await hashPassword(password, u ? fromHex(u.salt) : newSalt())
  if (!u || u.demo === 1 || !timingSafeEqual(candidate, u.pw_hash)) return bad(c, 'That email and password do not match.', 401)
  await startSession(c, u.id)
  return c.json((await me(c)) ?? null)
})

app.post('/api/auth/demo', async (c) => {
  if (await limited(c, `demo:${ip(c)}`, 30, 600)) return bad(c, 'Too many attempts. Wait a few minutes and try again.', 429)
  let u = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(DEMO_EMAIL).first<{ id: string }>()
  if (!u) {
    const id = 'demo-user'
    const settings: Settings = { ...DEFAULT_SETTINGS, lang: 'pcm', need: 'wheelchair', autoplay: true, textSize: 1 }
    await c.env.DB.batch([
      c.env.DB.prepare('INSERT OR IGNORE INTO users (id, email, name, pw_hash, salt, demo, created) VALUES (?, ?, ?, ?, ?, 1, ?)').bind(id, DEMO_EMAIL, 'Demo rider', 'none', 'none', now()),
      c.env.DB.prepare('INSERT OR IGNORE INTO profiles (user_id, settings_json) VALUES (?, ?)').bind(id, JSON.stringify(settings)),
    ])
    u = { id }
  }
  await startSession(c, u.id)
  return c.json(await me(c))
})

app.post('/api/auth/signout', async (c) => {
  const token = getCookie(c, COOKIE)
  if (token) await c.env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run()
  deleteCookie(c, COOKIE, { path: '/' })
  return c.json({ ok: true })
})

app.put('/api/settings', async (c) => {
  const id = c.get('userId')
  if (!id) return bad(c, 'Sign in to save your settings.', 401)
  const settings = parseSettings(await c.req.json().catch(() => null))
  await c.env.DB.prepare('INSERT INTO profiles (user_id, settings_json) VALUES (?1, ?2) ON CONFLICT(user_id) DO UPDATE SET settings_json = ?2').bind(id, JSON.stringify(settings)).run()
  return c.json(settings)
})

app.delete('/api/account', async (c) => {
  const id = c.get('userId')
  if (!id) return bad(c, 'Sign in first.', 401)
  const u = await c.env.DB.prepare('SELECT demo FROM users WHERE id = ?').bind(id).first<{ demo: number }>()
  if (u?.demo === 1) return bad(c, 'The demo account is shared and cannot be deleted. Sign out instead.', 403)
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM reports WHERE user_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM trips WHERE user_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM profiles WHERE user_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id),
  ])
  deleteCookie(c, COOKIE, { path: '/' })
  return c.json({ ok: true })
})

let reportCache: { at: number; counts: ReportCounts } | null = null
async function loadReports(c: C): Promise<ReportCounts> {
  if (reportCache && Date.now() - reportCache.at < 30_000) return reportCache.counts
  const { results } = await c.env.DB.prepare('SELECT station, kind, COUNT(*) AS n FROM reports WHERE created > ? GROUP BY station, kind').bind(now() - 30 * DAY).all<{ station: string; kind: ReportKind; n: number }>()
  const counts: ReportCounts = {}
  for (const r of results) (counts[r.station] ??= {})[r.kind] = r.n
  reportCache = { at: Date.now(), counts }
  return counts
}

app.post('/api/ask', async (c) => {
  const id = c.get('userId')
  if (await limited(c, id ? `ask-user:${id}` : `ask-ip:${ip(c)}`, id ? 30 : 20, 600)) return bad(c, 'You have asked a lot of questions. Wait a few minutes and try again.', 429)
  if (id && (await limited(c, `ask-ip:${ip(c)}`, 80, 600))) return bad(c, 'Too many questions from this network. Wait a few minutes and try again.', 429)
  const b = (await c.req.json().catch(() => null)) as Record<string, unknown> | null
  const text = String(b?.text ?? '').trim()
  if (!text) return bad(c, 'Type or say where you are going.')
  if (text.length > 500) return bad(c, 'Keep it under 500 characters.')
  const pick = (b?.pick ?? {}) as { origin?: unknown; destination?: unknown }
  const s = parseSettings({ lang: b?.lang, need: b?.need })
  const out = await ask(c.env, {
    text,
    lang: s.lang,
    need: s.need,
    reports: await loadReports(c),
    pick: { origin: typeof pick.origin === 'string' && station(pick.origin) ? pick.origin : undefined, destination: typeof pick.destination === 'string' && station(pick.destination) ? pick.destination : undefined },
  })
  if (out.rejected) console.log(JSON.stringify({ event: 'reply_rejected', count: out.rejected }))
  return c.json(out.answer)
})

app.post('/api/transcribe', async (c) => {
  if (await limited(c, `stt:${c.get('userId') ?? ip(c)}`, 20, 600)) return bad(c, 'Too many recordings. Wait a few minutes.', 429)
  const buf = await c.req.arrayBuffer()
  if (buf.byteLength === 0 || buf.byteLength > 1_500_000) return bad(c, 'The recording is empty or too long.')
  let bin = ''
  const bytes = new Uint8Array(buf)
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  const lang = (c.req.query('lang') as Lang) ?? 'en'
  const text = await transcribe(c.env, btoa(bin), LANGS.includes(lang) ? lang : 'en')
  if (!text) return bad(c, 'Opsis could not transcribe that. Type your question instead.', 404)
  return c.json({ text: text.slice(0, 500) })
})

// ---- trips
const tripView = (r: { id: string; from_id: string; to_id: string; created: number }) => {
  const f = computeFacts(r.from_id, r.to_id)
  return {
    id: r.id,
    from: r.from_id,
    to: r.to_id,
    fromName: station(r.from_id)?.name ?? r.from_id,
    toName: station(r.to_id)?.name ?? r.to_id,
    fare: f?.fare ?? null,
    wagePercent: f?.wagePercent ?? null,
    fromAccess: f?.from.access ?? 'unknown',
    toAccess: f?.to?.access ?? 'unknown',
    created: r.created,
  }
}

app.get('/api/trips', async (c) => {
  const id = c.get('userId')
  if (!id) return bad(c, 'Sign in to see your saved trips.', 401)
  const { results } = await c.env.DB.prepare('SELECT id, from_id, to_id, created FROM trips WHERE user_id = ? ORDER BY created DESC LIMIT 50').bind(id).all<{ id: string; from_id: string; to_id: string; created: number }>()
  return c.json({ trips: results.map(tripView) })
})

app.post('/api/trips', async (c) => {
  const id = c.get('userId')
  if (!id) return bad(c, 'Sign in to save trips.', 401)
  const b = (await c.req.json().catch(() => null)) as { from?: string; to?: string } | null
  if (!b?.from || !b?.to || !station(b.from) || !station(b.to) || b.from === b.to) return bad(c, 'Choose two different stations.')
  const dup = await c.env.DB.prepare('SELECT id FROM trips WHERE user_id = ? AND from_id = ? AND to_id = ?').bind(id, b.from, b.to).first()
  if (!dup) {
    const count = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM trips WHERE user_id = ?').bind(id).first<{ n: number }>()
    if ((count?.n ?? 0) >= 50) return bad(c, 'You have 50 saved trips. Delete one first.')
    await c.env.DB.prepare('INSERT INTO trips (id, user_id, from_id, to_id, created) VALUES (?, ?, ?, ?, ?)').bind(crypto.randomUUID(), id, b.from, b.to, now()).run()
  }
  return c.json({ ok: true })
})

app.delete('/api/trips/:id', async (c) => {
  const id = c.get('userId')
  if (!id) return bad(c, 'Sign in first.', 401)
  await c.env.DB.prepare('DELETE FROM trips WHERE id = ? AND user_id = ?').bind(c.req.param('id'), id).run()
  return c.json({ ok: true })
})

// ---- reports
app.post('/api/reports', async (c) => {
  const id = c.get('userId')
  if (!id) return bad(c, 'Sign in to send a report.', 401)
  if (await limited(c, `report:${id}`, 10, 3600)) return bad(c, 'You have sent several reports. Try again in an hour.', 429)
  const b = (await c.req.json().catch(() => null)) as { station?: string; kind?: string; note?: string } | null
  if (!b?.station || !station(b.station)) return bad(c, 'Choose a station.')
  if (!b.kind || !(REPORT_KINDS as readonly string[]).includes(b.kind)) return bad(c, 'Choose the kind of problem.')
  const note = String(b.note ?? '').trim().slice(0, 300)
  await c.env.DB.prepare('INSERT INTO reports (id, user_id, station, kind, note, created) VALUES (?, ?, ?, ?, ?, ?)').bind(crypto.randomUUID(), id, b.station, b.kind as ReportKind, note, now()).run()
  return c.json({ ok: true })
})

app.get('/api/stations/:id/board', async (c) => {
  const s = station(c.req.param('id'))
  if (!s) return bad(c, 'Station not found.', 404)
  const { results } = await c.env.DB.prepare('SELECT kind, COUNT(*) AS n FROM reports WHERE station = ? AND created > ? GROUP BY kind').bind(s.id, now() - 30 * DAY).all<{ kind: string; n: number }>()
  const counts = Object.fromEntries(REPORT_KINDS.map((k) => [k, results.find((r) => r.kind === k)?.n ?? 0]))
  c.header('Cache-Control', 'public, max-age=60')
  return c.json({ station: s.id, name: s.name, counts, total: Object.values(counts).reduce((a, b) => a + b, 0) })
})

app.get('/api/stations', (c) => {
  c.header('Cache-Control', 'public, max-age=3600')
  return c.json({ stations: stations.map((s) => ({ id: s.id, name: s.name })) })
})

app.all('/api/*', (c) => bad(c, 'Not found.', 404))
app.onError((e, c) => {
  console.log(JSON.stringify({ event: 'error', message: e instanceof Error ? e.message : 'unknown' }))
  return c.json({ error: 'Something went wrong on our side. Try again.' }, 500)
})

export default app
