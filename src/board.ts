// Talks to the scoreboard. Finished runs wait in a queue on the phone until they have been sent.
import { $, read, write } from './page.ts'

const API: string = import.meta.env.VITE_API ?? ''
interface Waiting { puzzle: string; day: string; guesses: (number | null)[] }
interface Place { name: string; total: number; rank: number; below: number }
interface Board { players: number; rows: { name: string; total: number }[]; me: Place | null }

let me = read<{ name: string; token: string } | null>('me', null)
let queue = read<Waiting[]>('queue', [])
let board: Board | null = null
let sending = false, trouble = ''

/** The date on this phone. */
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

/** This browser's Name It ID, if it has one. The scoreboard uses it only to refuse blocked browsers. */
const nameit = (): string | undefined => { try { return JSON.parse(localStorage.getItem('nameit2:token') ?? 'null') ?? undefined } catch { return undefined } }
class Refused extends Error { constructor(m: string, public status: number) { super(m) } }
export async function call(path: string, body?: unknown) {
  const r = await fetch(API + '/api/' + path, { ...(body ? { method: 'POST', body: JSON.stringify({ ...body, nameit: nameit() }) } : {}), signal: AbortSignal.timeout(10000) })
  const data = await r.json()
  if (!r.ok) throw new Refused(data.error ?? 'The scoreboard had a problem.', r.status)
  return data
}

export function add(run: Waiting) { queue.push(run); write('queue', queue) }

/** Send what is waiting, then fetch the board. Safe to call at any time. */
export async function sync() {
  if (sending) return
  sending = true; trouble = ''
  try {
    while (me && queue.length) {
      try { await call('run', { ...me, ...queue[0] }) }
      catch (e) { if (!(e instanceof Refused) || e.status === 429 || e.status >= 500) throw e; trouble = e.message }
      queue.shift(); write('queue', queue)
    }
    board = await call(`board?day=${today()}${me ? '&name=' + encodeURIComponent(me.name) : ''}`)
  } catch { trouble = queue.length ? 'Can’t reach the scoreboard. Your score is saved and will be sent later.' : 'Can’t reach the scoreboard right now.' }
  sending = false; draw()
}

const nth = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
/** "3rd of 8 today", plus a percentage once enough people have played for it to mean something. */
function standing(b: Board | null) {
  if (!b?.me) return ''
  return `${nth(b.me.rank)} of ${b.players} today` + (b.players >= 30 ? `. Better than ${Math.floor(b.me.below / (b.players - 1) * 100)}% of players.` : '')
}

let note = ''
export function draw() {
  const b = board
  $('join').hidden = !!me || !queue.length
  $('standing').textContent = trouble && queue.length && me ? trouble : note || standing(b) || (me && sending ? 'Sending your score…' : '')
  $('boardnote').textContent = b ? (b.players ? '' : 'Nobody yet today.') : trouble || 'Loading…'
  let rank = 0
  $('rows').replaceChildren(...(b?.rows ?? []).map((r, i, all) => {
    if (!i || r.total !== all[i - 1].total) rank = i + 1
    const li = document.createElement('li'); if (r.name === b?.me?.name) li.className = 'me'
    for (const text of [String(rank), r.name, String(r.total)]) { const s = document.createElement('span'); s.textContent = text; li.append(s) }
    return li
  }))
}
/** Put the board under a screen. */
export function place(main: HTMLElement, about = '') { main.append($('board')); note = about; draw(); void sync() }

$<HTMLFormElement>('join').onsubmit = async e => {
  e.preventDefault()
  const button = $('join').querySelector('button')!; button.disabled = true; $('joinerror').textContent = ''
  try { me = await call('join', { name: $<HTMLInputElement>('name').value }); write('me', me); $<HTMLInputElement>('name').blur(); draw(); await sync() }
  catch (x) { $('joinerror').textContent = x instanceof Refused ? x.message : 'No connection. Your score is saved, so try again in a bit.' }
  button.disabled = false
}
addEventListener('online', () => void sync())
