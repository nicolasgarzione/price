// Puts kept items on days. Writes bank/days.json, which only the server reads. Usage: node review/schedule.mjs
// Rows run in playing order, one of each kind, at most two auctions, best reveal last. Never change a day that has begun.
import fs from 'node:fs'
import { BANK, problems } from './check.mjs'
const PLAN = JSON.parse(fs.readFileSync(new URL('./plan.json', BANK), 'utf8')) // {"2026-12-29": "item-id item-id item-id item-id item-id", ...}
const items = JSON.parse(fs.readFileSync(BANK, 'utf8')), used = new Set(), days = []
for (const [day, ids] of Object.entries(PLAN)) {
  const five = ids.split(' ').map(id => items.find(i => i.id === id) ?? (() => { throw new Error('no item ' + id) })())
  if (new Set(five.map(i => i.slot)).size !== 5) throw new Error(day + ' needs one of each kind')
  for (const i of five) {
    if (!['approved', 'scheduled'].includes(i.status)) throw new Error(i.id + ' was never kept')
    if (used.has(i.id)) throw new Error(i.id + ' twice'); used.add(i.id)
    const bad = problems(i, items); if (bad.length) throw new Error(i.id + ': ' + bad)
    i.status = 'scheduled'; i.day = day
  }
  days.push({ day, id: 'day-' + day, items: five.map(({ id, name, context, price, reveal, slot, price_date, sources }) => ({ id, name, context, price, reveal, slot, price_date, source: sources[0] })) })
}
fs.writeFileSync(new URL('./days.json', BANK), JSON.stringify(days, null, 1)); fs.writeFileSync(BANK, JSON.stringify(items, null, 1))
console.log(`${days.length} days, ${days[0].day} to ${days.at(-1).day}`)
