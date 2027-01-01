import test from 'node:test'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { EMPTY, amount, counting, howFar, inWords, money, points, press, shareText, typed } from '../src/rules.ts'
import type { Entry } from '../src/rules.ts'
import { checkName } from '../src/names.ts'
import { DAYS, newTomorrow, puzzleFor } from '../server/src/days.ts'

const type = (keys: string) => keys.split(' ').reduce<Entry>((e, k) => press(e, k) ?? e, EMPTY)

test('scoring matches the plan', () => {
  for (const [g, p, want] of [[5, 6.23, 95], [3000, 28000, 51], [.03, .0369, 96], [15e6, 7.2e6, 84], [2e9, 23e6, 3], [7, 7, 100], [14, 7, 85], [70, 7, 50], [700, 7, 0], [7e9, 7, 0]]) assert.equal(points(g, p), want, `${g} for ${p}`)
  assert.equal(points(null, 5), 0); assert.equal(points(0, 5), 0)
})
test('keypad', () => {
  assert.equal(amount(type('2 . 5 m')), 2500000); assert.equal(typed(type('2 . 5 m')), '$2,500,000')
  assert.equal(amount(type('. 0 5')), .05); assert.equal(typed(type('. 0 5')), '$0.05'); assert.equal(typed(type('. 0')), '$0.0')
  assert.equal(amount(type('1 . 1 k')), 1100)
  assert.equal(amount(type('5 m m')), 5, 'same size again turns it off'); assert.equal(amount(type('5 m b')), 5e9)
  assert.equal(amount(type('. 0 3 6 9 9')), .0369, 'four decimals'); assert.equal(typed(type('1 . . 5')), '$1.5')
  assert.equal(amount(type('0 0 7')), 7)
  assert.deepEqual(type('5 m back'), EMPTY, 'deleting everything clears the size')
  assert.deepEqual(type('. back'), EMPTY)
  assert.equal(amount(type('9 9 9 9 9 9 9 9 9 9 9 9 9 9 9')), 999999999999999 > 999e12 ? 99999999999999 : 0)
  assert.equal(amount(type('9 9 9 0 0 0 b')), 999e12); assert.equal(press(type('9 9 9 0 0 1'), 'b'), null)
})
test('wording', () => {
  assert.equal(howFar(5, 6.23), 'You were 20% too low.'); assert.equal(howFar(3000, 28000), 'You were 9.3 times too low.')
  assert.equal(howFar(3000, .35), 'You were 8,571 times too high.'); assert.equal(howFar(6.3, 6.23), 'Basically perfect.')
  assert.equal(howFar(14, 7), 'You were 2 times too high.'); assert.equal(howFar(null, 7), 'Too slow.')
  assert.equal(howFar(1e6, .5), 'You were 2 million times too high.')
  assert.equal(inWords(.0369), '3.69 cents'); assert.equal(inWords(.01), '1 cent'); assert.equal(inWords(2460000), '2.46 million'); assert.equal(inWords(25000), '')
  assert.equal(money(.0369), '$0.0369'); assert.equal(money(2.5), '$2.50'); assert.equal(money(7200000), '$7,200,000')
})
test('the count-up only rises and lands exactly', () => {
  for (const p of [.0369, .35, 6.23, 28000, 44.6e6]) { let last = 0; for (let t = 0; t <= 1; t += .02) { const v = counting(p, t); assert.ok(v >= last && v <= p * 1.000001); last = v } assert.equal(counting(p, 1), p) }
})
test('items', () => {
  const all = DAYS.flatMap(r => r.items), words = (s: string) => s.split(/\s+/).length
  assert.equal(new Set(all.map(i => i.id)).size, all.length); for (const d of DAYS) assert.equal(d.items.length, 5)
  for (const i of all) { assert.ok(i.price > 0 && i.price_date && words(i.name) <= 12 && words(i.context) <= 12, i.id); assert.match(i.source.url, /^https:/); assert.ok(!(i.name + i.context).includes(money(i.price)), i.id) }
})
test('sharing has no spoilers', () => {
  const t = shareText('What Did It Cost?', [100, 84, 49, 85, 50], 'x'); assert.equal(t, 'What Did It Cost?\n368/500\n🟩🟨🟥🟩🟨\nx')
})
test('one five a day, and the last one stays up', () => {
  assert.equal(puzzleFor('2026-12-26').id, 'starter-1'); assert.equal(puzzleFor('2026-12-28').id, 'starter-2'); assert.equal(puzzleFor('2026-12-29').id, 'day-2026-12-29')
  DAYS.slice(2).forEach(d => assert.equal(puzzleFor(d.id.slice(4)).id, d.id, 'each on its own date'))
  const last = DAYS.at(-1)!.id; assert.equal(puzzleFor('2030-03-15').id, last); assert.ok(newTomorrow('2026-12-28')); assert.ok(!newTomorrow(last.slice(4)))
})

test('real names pass the filter, and hidden rude words do not', () => {
  for (const n of ['Ana L', 'Anna L', 'Diana Lopez', 'Juana Lee', 'Nic G', 'Cass']) assert.ok('name' in checkName(n), n)
  for (const n of ['f u c k', 'sh it', 'a n a l', 'an al', 'f.u.c.k', 'Ana fuck L']) assert.ok('error' in checkName(n), n)
})

test('no later item is in a file that git would publish', () => {
  const root = new URL('../', import.meta.url), read = (f: string) => fs.readFileSync(new URL(f, root), 'utf8'), starters = read('src/items.ts')
  const items: { id: string; name: string; reveal: string }[] = JSON.parse(read('bank/items.json')), secrets = items.filter(i => !starters.includes(`'${i.id}'`))
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n').filter(f => f && !f.endsWith('package-lock.json') && fs.existsSync(new URL(f, root)))
  assert.ok(secrets.length > 20 && files.length > 10)
  for (const f of files) { const text = read(f); for (const i of secrets) for (const s of [i.id, i.name, i.reveal]) assert.ok(!s || !text.includes(s), `${f} gives away ${i.id}`) }
})
