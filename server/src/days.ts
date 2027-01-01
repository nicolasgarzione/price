// Every day's five. Later days live in bank/days.json, which is private and is only ever built into the server.
import later from '../../bank/days.json' with { type: 'json' }
import { FIRST_DAY, PUZZLES } from '../../src/items.ts'
import type { Puzzle } from '../../src/items.ts'

export const DAYS: Puzzle[] = [...PUZZLES, ...(later as (Puzzle & { day: string })[]).map(({ id, items }) => ({ id, items }))]
const nth = (day: string) => Math.max(0, Math.round((Date.parse(day) - Date.parse(FIRST_DAY)) / 864e5))
/** After the last one, it stays up until new ones are added. */
export const puzzleFor = (day: string) => DAYS[Math.min(nth(day), DAYS.length - 1)]
export const newTomorrow = (day: string) => nth(day) + 1 < DAYS.length
