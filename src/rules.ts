// All the rules, with no page code, so the server can use the same file later.
export const SECONDS = 20
export const MAX_GUESS = 999e12

export type Size = 1 | 1e3 | 1e6 | 1e9
export interface Entry { digits: string; size: Size }
export const EMPTY: Entry = { digits: '', size: 1 }

/** How many times off, not how many dollars off. This is what makes a banana and a bridge equally fair. */
export const points = (guess: number | null, price: number) =>
  guess && guess > 0 ? Math.max(0, Math.round(100 - 50 * Math.abs(Math.log10(guess / price)))) : 0

/** Rounding hides floating point dust such as 1.1 * 1000 = 1100.0000000000002. */
export const amount = (e: Entry) => Number((Number(e.digits || 0) * e.size).toFixed(4))

/** One key press. Returns null when the key can't be used, so the page can say why. */
export function press(e: Entry, key: string): Entry | null {
  let { digits, size } = e
  if (key === 'back') { digits = digits.slice(0, -1); if (digits === '0') digits = ''; if (!digits) size = 1 }
  else if (key === 'k' || key === 'm' || key === 'b') { const s = ({ k: 1e3, m: 1e6, b: 1e9 } as const)[key]; size = size === s ? 1 : s }
  else if (key === '.') { if (digits.includes('.')) return e; digits = (digits || '0') + '.' }
  else if (/^\d$/.test(key)) {
    if ((digits.split('.')[1] ?? '').length >= 4) return e
    digits = digits === '0' ? key : digits + key
  } else return e
  const next = { digits, size }
  return amount(next) > MAX_GUESS ? null : next
}

const places = (n: number) => Number.isInteger(n) ? 0 : Math.max(2, (String(Number(n.toFixed(4))).split('.')[1] ?? '').length)
export const money = (n: number, dp = places(n)) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })

/** The full amount while typing. Keeps a trailing point or zero, so every key press shows. */
export function typed(e: Entry) {
  if (e.size !== 1) return money(amount(e))
  const [whole, part] = (e.digits || '0').split('.')
  return '$' + Number(whole).toLocaleString('en-US') + (part === undefined ? '' : '.' + part)
}

const UNITS: [number, string][] = [[1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]
const big = (n: number, dp: number) => {
  for (const [u, w] of UNITS) if (n >= u) return Number((n / u).toFixed(dp)).toLocaleString('en-US') + ' ' + w
  return null
}
/** "2.5 million" or "3.69 cents". Empty when the plain number already reads easily. */
export function inWords(n: number) {
  if (n > 0 && n < 1) { const c = Number((n * 100).toFixed(2)); return c + (c === 1 ? ' cent' : ' cents') }
  return big(n, 3) ?? ''
}

export function howFar(guess: number | null, price: number) {
  if (!guess) return 'Too slow.'
  if (Math.abs(guess - price) / price <= .02) return 'Basically perfect.'
  const way = guess < price ? 'low' : 'high', times = Math.max(guess / price, price / guess)
  if (times < 2) return `You were ${Math.round(Math.abs(guess - price) / price * 100)}% too ${way}.`
  const n = big(times, 1) ?? (times < 9.95 ? String(Number(times.toFixed(1))) : Math.round(times).toLocaleString('en-US'))
  return `You were ${n} times too ${way}.`
}

export type Grade = 'near' | 'mid' | 'far'
export const grade = (p: number): Grade => p >= 85 ? 'near' : p >= 50 ? 'mid' : 'far'
/** Never contains an item name or a price. */
export const shareText = (title: string, pts: number[], link: string) =>
  `${title}\n${pts.reduce((a, b) => a + b, 0)}/500\n${pts.map(p => ({ near: '🟩', mid: '🟨', far: '🟥' })[grade(p)]).join('')}\n${link}`

/** The count-up at time t (0 to 1). Multiplies its way up, fast then slow, so a penny and a bridge feel the same. */
export function counting(price: number, t: number) {
  const from = price > 1000 ? 1 : price / 1000
  return t >= 1 ? price : from * (price / from) ** (1 - (1 - t) ** 3)
}
