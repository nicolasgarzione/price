// Plays the first two days on phone-sized screens. Usage: node test/play.mjs URL OUT_DIR [webkit]
import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
const [url, out, which] = process.argv.slice(2)
const b = which === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' }), errors = []
const phone = async (w, h, more = {}) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ...more })
  const p = (await onDay(c, '2026-12-27'), await c.newPage()); p.on('pageerror', e => errors.push(e.message)); await p.goto(url); return p
}
/** Moves the phone's clock to midday on a date. */
const onDay = (c, day) => c.addInitScript(by => { const R = window.__Date ??= Date; window.Date = class extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + by) } static now() { return R.now() + by } } }, Date.parse(day + 'T12:00') - Date.now())
const at = p => p.evaluate(() => document.body.dataset.at)
const keys = async (p, s) => { for (const k of s.split(' ')) await p.tap(`[data-k="${k}"]`) }
const landed = p => p.waitForSelector('#reveal.landed', { timeout: 4000 })
/** Nothing may stick out sideways, and the guess screen must not scroll or overlap. */
const fits = async (p, what) => {
  const r = await p.evaluate(() => {
    const m = document.querySelector('main:not([hidden])'), W = innerWidth, wide = [...m.querySelectorAll('*')].filter(e => { const q = e.getBoundingClientRect(); return q.width && !e.closest('.sr') && (q.right > W + 1 || q.left < -1 || (e.scrollWidth > e.clientWidth + 2 && e.matches('.price'))) }).map(e => e.id || e.className)
    const box = s => document.querySelector(s).getBoundingClientRect(), g = m.id === 'guess'
    return { wide, tall: document.documentElement.scrollHeight - innerHeight, crash: g && box('#guess .context').bottom > box('#amount').top + 1, key: g ? box('#pad button').height : 44, lock: g ? box('#lock').bottom <= innerHeight : true }
  })
  assert.deepEqual(r.wide, [], what + ' too wide'); assert.ok(!r.crash, what + ' overlaps'); assert.ok(r.key >= 44); assert.ok(r.lock, what)
  if (/guess|reveal/.test(what)) assert.ok(r.tall <= 0, `${what} scrolls by ${r.tall}`)
}
const G = [['5', '3 k', '. 0 3', '1 5 m', '2 b'], ['7 5 k', '. 2 5', '9 9 9 0 0 0 b', '6 . 2 m', '4 4 . 6 m']]
// Each part has its own phone, so they can all run at once.
await Promise.all([
  ...[[375, 548, 'se', {}], [393, 660, 'iphone', {}], [393, 660, 'dark', { colorScheme: 'dark' }], [1280, 800, 'desktop', { isMobile: false }]].map(async ([w, h, name, more]) => {
  let p = await phone(w, h, more); await fits(p, 'home'); await p.screenshot({ path: `${out}/${name}-home.png` }); assert.equal(await at(p), 'home'); 
  for (const r of [0, 1]) {
    if (r) { const c = p.context(); await p.close(); await onDay(c, '2026-12-28'); p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(url); assert.equal(await at(p), 'home', 'a new day starts fresh') }
    await p.tap('#start'); await p.waitForSelector('#guess', { state: 'visible' })
    for (let i = 0; i < 5; i++) {
      await fits(p, `${name} guess ${r}${i}`); await keys(p, G[r][i]); await fits(p, `${name} guess typed ${r}${i}`)
      await p.screenshot({ path: `${out}/${name}-g${r}${i}.png` })
      await p.tap('#lock'); assert.ok(!(await p.isVisible('#next')), 'Next hidden during the count-up'); await landed(p); await p.waitForTimeout(500)
      await fits(p, `${name} reveal ${r}${i}`); await p.screenshot({ path: `${out}/${name}-r${r}${i}.png` }); await p.tap('#next')
    }
    assert.equal(await at(p), 'score'); await fits(p, 'score'); await p.screenshot({ path: `${out}/${name}-score${r}.png`, fullPage: true })
    if (!r) { assert.equal(await p.textContent('#total'), `${95 + 51 + 96 + 84 + 3}/500`); await p.reload(); assert.equal(await at(p), 'score'); await p.tap('#share'); await p.waitForTimeout(150); console.log(name, await p.textContent('#share')) }
    assert.match(await p.textContent('#tomorrow'), /tomorrow/)
  }
  await p.reload(); assert.equal(await at(p), 'score', 'one go a day'); await p.context().close(); console.log(name, 'ok')
}),
  (async () => { // The clock: reloading adds nothing, zero submits what was typed, an empty zero still plays the reveal, and it all works offline.
  const p = await phone(393, 660); await p.tap('#start'); await p.waitForSelector('#guess', { state: 'visible' }); await p.context().setOffline(true)
  await p.tap('#lock'); assert.match(await p.textContent('#words'), /Enter a price first/); await keys(p, '6'); await p.waitForTimeout(16000)
  assert.ok(+(await p.textContent('#secs')) <= 4); await p.screenshot({ path: `${out}/low.png` }); await landed(p).catch(() => p.waitForSelector('#reveal.landed')); assert.match(await p.textContent('#said'), /Time ran out. You said \$6/)
  await p.context().setOffline(false); await p.tap('#next')
  const d = await p.evaluate(() => JSON.parse(localStorage['price:run']).deadline); await keys(p, '4 2 k'); await p.reload()
  assert.equal(await p.evaluate(() => JSON.parse(localStorage['price:run']).deadline), d); assert.equal(await p.textContent('#amount'), '$42,000')
  await p.goto('about:blank'); await p.waitForTimeout(20500); await p.goto(url); await landed(p); assert.match(await p.textContent('#said'), /\$42,000/, 'late reopen submits what was saved')
  await p.tap('#next'); await p.waitForSelector('#reveal', { state: 'visible', timeout: 23000 }); await landed(p); assert.equal(await p.textContent('#off'), 'Too slow.'); await p.screenshot({ path: `${out}/slow.png` }); console.log('clock ok')
})(),
  (async () => { // Reduced motion skips the count-up; no timer; keyboard; storage blocked.
  const c = await b.newContext({ reducedMotion: 'reduce' }); await c.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked') } }))
  const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(url); await p.click('#untimed'); await p.waitForSelector('#guess', { state: 'visible' }); assert.ok(!(await p.isVisible('#clock')))
  for (const k of ['2', '.', '5', 'm', 'Backspace', '7', 'Enter']) await p.keyboard.press(k)
  assert.equal(await at(p), 'reveal'); assert.ok(await p.isVisible('#next')); assert.match(await p.textContent('#said'), /\$2,700,000/); await p.keyboard.press('Enter'); assert.equal(await at(p), 'guess'); assert.equal(await p.textContent('#amount'), '$0'); console.log('keyboard ok')
})(),
])
assert.deepEqual(errors, []); console.log('play ok'); await b.close()
