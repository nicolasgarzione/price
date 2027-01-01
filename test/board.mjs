// The scoreboard, against a LOCAL server only. Usage: node test/board.mjs URL OUT_DIR
import { webkit } from 'playwright-core'
import assert from 'node:assert/strict'
const [url, out] = process.argv.slice(2)
if (!/^(localhost|127\.|192\.168\.)/.test(new URL(url).hostname)) { console.error('Refusing to add test players to a live scoreboard.'); process.exit(1) }
const b = await webkit.launch(), errors = [], tag = Math.random().toString(36).slice(2, 6)
const phone = async () => { const c = await b.newContext({ viewport: { width: 393, height: 660 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(url); return p }
const play = async (p, button, keys) => { await p.tap(button); await p.waitForSelector('#guess', { state: 'visible' }); for (const k of keys) { for (const x of k.split(' ')) await p.tap(`[data-k="${x}"]`); await p.tap('#lock'); await p.tap('#next') } }
const good = ['5', '3 k', '. 0 3', '1 5 m', '2 b'], perfect = ['6 . 2 3', '2 8 k', '. 0 3 6 9', '7 . 2 m', '2 3 m']
const has = (p, sel, re) => p.waitForFunction(([s, r]) => new RegExp(r).test(document.querySelector(s)?.textContent ?? ''), [sel, re.source], { timeout: 6000 })
const ana = 'Ana ' + tag, bo = 'Bo ' + tag
const p = await phone(); await play(p, '#start', good)
assert.ok(await p.isVisible('#join')); await p.fill('#name', 'x'); await p.tap('#join button'); await has(p, '#joinerror', /2 to 14/)
await p.screenshot({ path: `${out}/join.png` }); await p.fill('#name', ana); await p.tap('#join button'); await has(p, '#rows', new RegExp(ana)); assert.ok(!(await p.isVisible('#join'))); assert.match(await p.textContent('#standing'), /of \d+ today/)
assert.match(await p.textContent('#rows .me'), /329$/)
const q = await phone(); await q.waitForFunction(() => localStorage['price:five']); await q.route('**/api/**', r => r.abort()); await play(q, '#start', perfect)   // no signal while playing
await q.fill('#name', bo); await q.tap('#join button'); await has(q, '#joinerror', /score is saved/); await q.unroute('**/api/**'); await q.reload()
await q.fill('#name', ana.toUpperCase()); await q.tap('#join button'); await has(q, '#joinerror', /taken/)
await q.fill('#name', bo); await q.tap('#join button'); await has(q, '#rows .me', /500$/); await q.screenshot({ path: `${out}/board.png`, fullPage: true })
const u = await phone(); await u.route('**/api/run', r => r.abort()); await play(u, '#start', good); await u.fill('#name', 'Cy ' + tag); await u.tap('#join button'); await has(u, '#standing', /sent later/)
await u.unroute('**/api/run'); await u.reload(); await has(u, '#rows .me', /329$/); assert.match(await u.textContent("#standing"), /^\d+(st|nd|rd|th) of \d+ today/)
{ const u = await phone(); await play(u, '#untimed', perfect); await has(u, '#standing', /stay off/); assert.ok(!(await u.isVisible('#join'))) }
// Straight at the service.
const mine = await p.evaluate(() => JSON.parse(localStorage['price:me'])), day = await p.evaluate(() => JSON.parse(localStorage['price:run']).day), ok = { ...mine, day, puzzle: 'starter-1', guesses: [6.23, 28000, .0369, 7200000, null] }
const post = async body => (await fetch(new URL('api/run', url), { method: 'POST', body: JSON.stringify(body) })).status
for (const [what, body, want] of [['token', { ...ok, token: 'x' }, 403], ['future', { ...ok, day: '2099-01-01' }, 400], ['old', { ...ok, day: '2026-01-01' }, 410], ['puzzle', { ...ok, puzzle: 'starter-2' }, 410], ['short', { ...ok, guesses: [1] }, 400], ['negative', { ...ok, guesses: [-1, 1, 1, 1, 1] }, 400], ['text', { ...ok, guesses: ['1', 1, 1, 1, 1] }, 400], ['junk', undefined, 400], ['twice', ok, 200]]) assert.equal(await post(body), want, what)
const j = await (await fetch(new URL(`api/board?day=${day}&name=${encodeURIComponent(ana)}`, url))).json()
assert.equal(j.me.total, 329, 'second try ignored'); assert.ok(!JSON.stringify(j).includes(mine.token))
assert.deepEqual((await (await fetch(new URL('api/board?day=2026-12-01', url))).json()).rows, [], 'other days are separate')
for (const [d, want] of [['2099-01-01', 400], ['junk', 400], [day, 200]]) assert.equal((await fetch(new URL('api/day?day=' + d, url))).status, want, 'day ' + d)
assert.deepEqual(errors, []); console.log('board ok'); await b.close()
