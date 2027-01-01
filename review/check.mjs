// The validator from section 7 and 8 of the plan. Usage: node review/check.mjs
import fs from 'node:fs'
export const BANK = process.env.PRICE_BANK ? new URL('file://' + process.env.PRICE_BANK) : new URL('../bank/items.json', import.meta.url)
const words = s => s.trim().split(/\s+/).length
export function problems(i, all) {
  const p = [], text = i.name + ' ' + i.context
  if (!i.price_date || !/^\d{4}(-\d\d){0,2}$/.test(i.price_date)) p.push('missing date')
  if (!(i.price > 0)) p.push('price must be above zero')
  if (!i.sources?.length || !i.sources.every(s => /^https:\/\//.test(s.url))) p.push('missing source')
  if (words(i.name) > 12) p.push('name over 12 words'); if (words(i.context) > 12) p.push('date line over 12 words')
  if (!i.context.includes(i.price_date.slice(0, 4))) p.push('date line doesn’t show the year')
  if (text.includes('$' + i.price.toLocaleString('en-US'))) p.push('price is in the prompt')
  if (/record|surprising|cheap|expensive|priceless/i.test(text)) p.push('prompt hints at the price')
  if (i.slot === 'tiny' && i.price >= 1) p.push('tiny must be under $1'); if (i.slot === 'enormous' && i.price <= 1e6) p.push('enormous must be over $1 million')
  if (!['tiny', 'regular', 'history', 'enormous', 'what'].includes(i.slot)) p.push('unknown slot')
  if (all.filter(x => x.id === i.id).length > 1) p.push('duplicate id')
  return p
}
export function summary(all) {
  const by = {}
  for (const i of all) { const s = by[i.slot] ??= { candidate: 0, approved: 0, rejected: 0 }; s[i.status] = (s[i.status] ?? 0) + 1 }
  return { by, days: Math.min(...['tiny', 'regular', 'history', 'enormous', 'what'].map(s => by[s]?.approved ?? 0)) }
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const all = JSON.parse(fs.readFileSync(BANK, 'utf8')); let bad = 0
  for (const i of all) for (const p of problems(i, all)) { bad++; console.log(`${i.id}: ${p}`) }
  const s = summary(all); console.table(s.by); console.log(`${all.length} items, ${bad} problems, ${s.days} full days approved`); process.exitCode = bad ? 1 : 0
}
