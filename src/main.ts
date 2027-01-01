import * as board from './board.ts'
import { five, load } from './five.ts'
import { PUZZLES } from './items.ts'
import type { Item } from './items.ts'
import { $, read, write } from './page.ts'
import { EMPTY, SECONDS, amount, counting, grade, howFar, inWords, money, points, press, shareText, typed } from './rules.ts'
import type { Entry } from './rules.ts'

const all = (s: string) => document.querySelectorAll<HTMLElement>(s)
const calm = matchMedia('(prefers-reduced-motion: reduce)')
/** `deadline` is a wall-clock time and is saved, so leaving, locking the phone or reloading never adds time. */
interface Run { puzzle: string; items?: Item[]; day: string; timed: boolean; i: number; at: 'guess' | 'reveal' | 'score'; deadline: number; entry: Entry; guesses: (number | null)[]; left: number[] }
let run = read<Run | null>('run', null)
/** A run carries its own five. Ones saved by the first version don't, and were always starters. */
const itemsOf = (r: Run): Item[] => r.items ?? PUZZLES.find(p => p.id === r.puzzle)?.items ?? []
if (run && (!itemsOf(run).length || !Array.isArray(run.guesses))) run = null
/** Everyone gets one go at each day's five. A run left half done is finished first, whatever the day. */
const played = () => { const f = five(); return run?.at === 'score' && (f ? run.puzzle === f.puzzle.id : run.day === board.today()) }

const save = () => write('run', run)
const item = () => itemsOf(run!)[run!.i]
const scores = (r: Run) => r.guesses.map((g, i) => points(g, itemsOf(r)[i].price))
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)

/** Sizes the price to its longest text, so 999 trillion still fits on one line. */
const fit = (el: HTMLElement, text: string) => el.style.setProperty('--n', String(Math.max(4, text.length - (text.match(/[,.]/g)?.length ?? 0) * .55)))

function show(id: 'home' | 'guess' | 'reveal' | 'score') {
  for (const m of all('main')) m.hidden = m.id !== id
  document.body.dataset.at = id; scrollTo(0, 0)
}
function describe() {
  for (const e of all('.name')) e.textContent = item().name
  for (const e of all('.context')) e.textContent = item().context
  for (const e of all('.count')) e.textContent = `${run!.i + 1} of ${itemsOf(run!).length}`
}

function home() {
  show('home'); $('trouble').textContent = ''; board.place($('home'))
  // After the last day the same five stay up, and only the server knows that.
  void load().then(() => { if (document.body.dataset.at === 'home' && played()) score() })
}
async function begin(timed: boolean) {
  $('trouble').textContent = five() ? '' : 'Getting today’s five…'
  const f = five() ?? await load()
  if (document.body.dataset.at !== 'home') return
  if (!f) { $('trouble').textContent = 'Can’t get today’s five. Check your connection and try again.'; return }
  if (played()) return score()
  run = { puzzle: f.puzzle.id, items: f.puzzle.items, day: f.day, timed, i: 0, at: 'guess', deadline: 0, entry: EMPTY, guesses: [], left: [] }
  ask()
}
function ask() {
  run!.at = 'guess'; run!.entry = EMPTY; run!.deadline = Date.now() + SECONDS * 1000; save()
  resumeGuess()
}
let nudge = 0
function resumeGuess() {
  describe(); show('guess'); clearTimeout(nudge); $('words').className = ''
  $('clock').hidden = !run!.timed; drawEntry(); tick()
  $('guess').querySelector<HTMLElement>('.name')!.focus({ preventScroll: true })
}

function drawEntry() {
  const e = run!.entry, v = amount(e), text = typed(e)
  $('amount').textContent = text; fit($('amount'), text); $('amount').classList.toggle('none', !e.digits)
  $('words').textContent = inWords(v) || ' '
  for (const b of all('.size')) b.setAttribute('aria-pressed', String(e.size === { k: 1e3, m: 1e6, b: 1e9 }[b.dataset.k!]))
}
function say(text: string) {
  $('words').textContent = text; $('words').className = 'nudge'; clearTimeout(nudge)
  nudge = window.setTimeout(() => { $('words').className = ''; if (run?.at === 'guess') drawEntry() }, 1600)
}
const late = () => run!.timed && Date.now() >= run!.deadline
function key(k: string) {
  if (run?.at !== 'guess') return
  if (late()) return submit()
  const e = press(run.entry, k)
  if (!e) return say('That’s as high as it goes')
  clearTimeout(nudge); $('words').className = ''
  run.entry = e; save(); drawEntry()
}
function lock() {
  if (run?.at !== 'guess') return
  if (!late() && !amount(run.entry)) return say('Enter a price first')
  submit()
}

let frame = 0
function tick() {
  cancelAnimationFrame(frame)
  if (run?.at !== 'guess' || !run.timed) { $('secs').textContent = ''; return }
  const left = run.deadline - Date.now()
  if (left <= 0) return submit()
  const s = Math.ceil(left / 1000), low = s <= 5
  $('clock').firstElementChild!.setAttribute('style', `transform:scaleX(${Math.min(1, left / SECONDS / 1000)})`)
  $('clock').classList.toggle('low', low); $('secs').textContent = low ? String(s) : ''
  frame = requestAnimationFrame(tick)
}
/** The deadline can pass while the page is asleep, so check the moment it wakes. */
for (const e of ['visibilitychange', 'pageshow', 'focus']) addEventListener(e, () => { if (!document.hidden) tick() }, true)

function submit() {
  if (run?.at !== 'guess') return
  cancelAnimationFrame(frame)
  run.guesses[run.i] = amount(run.entry) || null
  run.left[run.i] = run.timed ? Math.max(0, run.deadline - Date.now()) : 0
  run.at = 'reveal'; save(); reveal(true)
}

function reveal(play: boolean) {
  const r = run!, it = item(), g = r.guesses[r.i], pts = points(g, it.price), final = money(it.price)
  describe(); show('reveal')
  const box = $('reveal'), price = $('price'), dp = final.split('.')[1]?.length ?? 0
  fit(price, final)
  const outOfTime = r.timed && r.left[r.i] === 0
  $('sofar').textContent = `${sum(scores(r))} points`
  $('pricewords').textContent = inWords(it.price)
  $('pts').textContent = `${pts} ${pts === 1 ? 'point' : 'points'}`; $('pts').dataset.g = grade(pts)
  $('off').textContent = howFar(g, it.price)
  $('said').textContent = g ? `${outOfTime ? 'Time ran out. ' : ''}You said ${money(g)}` : 'No guess, no points'
  $('line').textContent = it.reveal
  const a = $<HTMLAnchorElement>('source'); a.href = it.source.url; a.textContent = `Source: ${it.source.name}`
  $('next').textContent = r.i + 1 < itemsOf(r).length ? 'Next' : 'See your score'
  $('speak').textContent = ''
  const land = () => {
    price.textContent = final; box.className = 'landed'
    $('speak').textContent = `${it.name} cost ${final}. ${pts} points. ${howFar(g, it.price)}`
    $('next').focus({ preventScroll: true })
  }
  if (!play || calm.matches) return land()
  // Next stays hidden until the price lands, so a double tap on Lock it in can't skip the reveal.
  box.className = 'counting'
  let from = 0
  const step = (now: number) => {
    if (run !== r || r.at !== 'reveal') return
    from ||= now
    const t = (now - from) / 1100
    if (t >= 1) return land()
    price.textContent = money(counting(it.price, t), dp)
    requestAnimationFrame(step)
  }
  price.textContent = money(0, dp); requestAnimationFrame(step)
}

function next() {
  if (run?.at !== 'reveal') return
  if (run.i + 1 < itemsOf(run).length) { run.i++; return ask() }
  run.at = 'score'; save()
  if (run.timed) board.add({ puzzle: run.puzzle, day: run.day, guesses: run.guesses })
  score()
}

function score() {
  const r = run!, pts = scores(r)
  show('score')
  $('day').textContent = date(r.day) + (r.timed ? '' : ', no timer')
  $('total').innerHTML = `${sum(pts)}<small>/500</small>`
  $('recap').replaceChildren(...itemsOf(r).map((it, i) => {
    const li = document.createElement('li'), add = (tag: string, text: string, cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; li.append(e); return e }
    add('b', String(pts[i]), 'mark').dataset.g = grade(pts[i])
    add('span', it.name, 'what'); add('b', money(it.price), 'cost')
    add('span', r.guesses[i] ? `You said ${money(r.guesses[i]!)}` : 'Too slow', 'you')
    return li
  }))
  // For the first friend test: tells us whether 20 seconds is right (section 11 of the plan).
  const out = r.left.filter(l => l === 0).length, used = r.left.filter(l => l > 0)
  $('timing').textContent = !r.timed ? '' : `Seconds left when you locked in: ${used.length ? Math.round(sum(used) / used.length / 1000) : 0} on average.${out ? ` Ran out of time on ${out}.` : ''}`
  const tomorrow = () => { const f = five(); $('tomorrow').textContent = !f ? '' : f.more ? 'Five new ones tomorrow.' : 'New ones coming soon.' }
  tomorrow(); void load().then(tomorrow)
  $('share').textContent = 'Share'
  $('total').focus({ preventScroll: true })
  board.place($('score'), r.timed ? '' : 'Runs without the timer stay off the board.')
}

const date = (day: string) => new Date(day + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
async function share() {
  const text = shareText(`Price, ${date(run!.day)}`, scores(run!), location.href.split(/[?#]/)[0])
  if (navigator.share) { try { await navigator.share({ text }); return } catch (e) { if ((e as Error).name === 'AbortError') return } }
  $('share').textContent = await copy(text) ? 'Copied' : 'Couldn’t copy'
}
/** Over plain http (the home wifi test) phones offer neither the share sheet nor the clipboard, so fall back to a selected text box. */
async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true } catch { /* use the old way */ }
  const t = document.createElement('textarea'); t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'
  document.body.append(t); t.select(); t.setSelectionRange(0, text.length)
  try { return document.execCommand('copy') } catch { return false } finally { t.remove() }
}

$('start').onclick = () => begin(true)
$('untimed').onclick = () => begin(false)
$('lock').onclick = lock
$('next').onclick = next
$('share').onclick = share

for (const b of all('#pad button')) {
  // Act on touch down, so fast two-thumb typing never drops a digit. A click with detail 0 comes from a screen reader or keyboard.
  b.onpointerdown = e => { if (e.button === 0) { key(b.dataset.k!); b.classList.add('down') } }
  b.onpointerup = b.onpointercancel = b.onpointerleave = () => b.classList.remove('down')
  b.onclick = e => { if (e.detail === 0) key(b.dataset.k!) }
}
addEventListener('keydown', e => {
  if (run?.at !== 'guess' || e.metaKey || e.ctrlKey || e.altKey) return
  const k = e.key === 'Backspace' ? 'back' : e.key.toLowerCase()
  if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) lock() }
  else if (/^(\d|\.|k|m|b|back)$/.test(k)) { e.preventDefault(); if (!e.repeat || k === 'back') key(k) }
})

/** A finished run shows its score until the next five arrive, even if the page was left open overnight. */
const arrive = () => played() ? score() : home()
if (run?.at === 'guess') resumeGuess()
else if (run?.at === 'reveal') reveal(false)
else arrive()
document.addEventListener('visibilitychange', () => { if (!document.hidden && document.body.dataset.at === 'score' && !played()) home() })
