// The daily scoreboard. Phones send guesses, not scores: the points are worked out here with the game's own rules.
// It also hands out each day's five, never a day that hasn't begun. Prices are then on the phone, so a determined cheat can still pass; guesses are kept so scores can be checked.
import { newTomorrow, puzzleFor } from './days.ts'
import { checkName, nameKey } from '../../src/names.ts'
import { MAX_GUESS, points } from '../../src/rules.ts'

interface Env { DB: D1Database; LIMIT: RateLimit }
const ORIGINS = ['https://nicolasgarzione.github.io'], HOUR = 36e5
class Refuse extends Error { constructor(public status: number, message: string) { super(message) } }
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('')

/** Days follow each player's own clock. A day exists once it has begun somewhere on earth. */
function realDay(day: unknown) {
  const start = typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day) ? Date.parse(day) : NaN
  if (Number.isNaN(start) || start > Date.now() + 14 * HOUR) throw new Refuse(400, 'That day hasn’t started.')
  return { day: day as string, start }
}

/** Browsers Nicolas has blocked by hand. They are known by the ID that Name It, on the same site, keeps in the browser. To undo, delete the row. */
async function allowed(body: any, env: Env) {
  if (typeof body?.nameit === 'string' && await env.DB.prepare('SELECT 1 FROM blocked WHERE id = ?').bind(await hash(body.nameit)).first()) throw new Refuse(403, 'This browser can’t use the leaderboard.')
}

async function join(body: any, env: Env) {
  const checked = checkName(body?.name)
  if ('error' in checked) throw new Refuse(400, checked.error)
  const key = nameKey(checked.name), token = crypto.randomUUID()
  const made = await env.DB.prepare('INSERT INTO players (key, name, token, created) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING').bind(key, checked.name, await hash(token), Date.now()).run()
  if (!made.meta.changes) throw new Refuse(409, 'That name is taken. Add an initial?')
  return { name: checked.name, token }
}

async function submit(body: any, env: Env) {
  const key = nameKey(String(body?.name ?? ''))
  const player = await env.DB.prepare('SELECT token FROM players WHERE key = ?').bind(key).first<{ token: string }>()
  if (!player || player.token !== await hash(String(body?.token ?? ''))) throw new Refuse(403, 'This phone doesn’t own that name.')
  const { day, start } = realDay(body.day), puzzle = puzzleFor(day), guesses = body.guesses
  // Open until 48 hours after the day has ended everywhere, for runs finished without signal.
  if (Date.now() > start + (24 + 12 + 48) * HOUR) throw new Refuse(410, 'That day’s board is closed.')
  if (body.puzzle !== puzzle.id) throw new Refuse(410, 'Those weren’t that day’s five. Reload to get the new ones.')
  if (!Array.isArray(guesses) || guesses.length !== puzzle.items.length || !guesses.every(g => g === null || (typeof g === 'number' && g > 0 && g <= MAX_GUESS))) throw new Refuse(400, 'Incomplete run.')
  const total = puzzle.items.reduce((sum, it, i) => sum + points(guesses[i], it.price), 0)
  const made = await env.DB.prepare('INSERT INTO runs (key, puzzle, day, total, guesses, created) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING')
    .bind(key, puzzle.id, day, total, JSON.stringify(guesses), Date.now()).run()
  return { counted: !!made.meta.changes }
}

/** One day's rankings. With a name, also says where that player came, even below the top 50. */
async function board(query: URLSearchParams, env: Env) {
  const { day } = realDay(query.get('day')), puzzle = puzzleFor(day).id, key = nameKey(query.get('name') ?? '')
  const [rows, count, me] = await env.DB.batch<any>([
    env.DB.prepare('SELECT p.name, r.total FROM runs r JOIN players p ON p.key = r.key WHERE r.day = ? AND r.puzzle = ? ORDER BY r.total DESC, r.created LIMIT 50').bind(day, puzzle),
    env.DB.prepare('SELECT COUNT(*) AS n FROM runs WHERE day = ? AND puzzle = ?').bind(day, puzzle),
    env.DB.prepare(`SELECT p.name, m.total, SUM(r.total > m.total) + 1 AS rank, SUM(r.total < m.total) AS below FROM runs m JOIN players p ON p.key = m.key
      JOIN runs r ON r.day = m.day AND r.puzzle = m.puzzle WHERE m.key = ? AND m.puzzle = ? AND m.day = ? GROUP BY m.key`).bind(key, puzzle, day)])
  return { day, players: count.results[0].n, rows: rows.results, me: me.results[0] ?? null }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = req.headers.get('origin') ?? '', { pathname: path, searchParams } = new URL(req.url)
    const headers: Record<string, string> = { 'cache-control': 'no-store', vary: 'origin' }
    if (ORIGINS.includes(origin)) Object.assign(headers, { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' })
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    try {
      if (req.method === 'GET' && path === '/api/board') return Response.json(await board(searchParams, env), { headers })
      if (req.method === 'GET' && path === '/api/day') {
        const { day } = realDay(searchParams.get('day'))
        return Response.json({ day, puzzle: puzzleFor(day), more: newTomorrow(day) }, { headers })
      }
      if (req.method !== 'POST' || !['/api/join', '/api/run'].includes(path)) throw new Refuse(404, 'Not found.')
      if (!(await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') ?? 'local' })).success) throw new Refuse(429, 'Too fast. Try again in a minute.')
      const text = await req.text()
      if (text.length > 5000) throw new Refuse(413, 'Too big.')
      let body: unknown
      try { body = JSON.parse(text) } catch { throw new Refuse(400, 'Bad request.') }
      await allowed(body, env)
      return Response.json(await (path === '/api/join' ? join(body, env) : submit(body, env)), { headers })
    } catch (e) {
      if (e instanceof Refuse) return Response.json({ error: e.message }, { status: e.status, headers })
      console.error(e); return Response.json({ error: 'The scoreboard had a problem.' }, { status: 500, headers })
    }
  },
}
