// Today's five, from the server. Saved on the phone, so it is fetched once a day and then works without signal.
import { call, today } from './board.ts'
import type { Puzzle } from './items.ts'
import { read, write } from './page.ts'

interface Five { day: string; puzzle: Puzzle; more: boolean }
let saved = read<Five | null>('five', null), asking: Promise<Five | null> | null = null

/** Today's five if this phone has them already. */
export const five = () => saved?.day === today() && saved.puzzle?.items?.length ? saved : null
/** Fetches them if needed. Null means there was no way to get them. */
export function load(): Promise<Five | null> {
  // `more` can change when new days are added, so a last day is asked about again.
  if (five()?.more) return Promise.resolve(five())
  return asking ??= (call('day?day=' + today()) as Promise<Five>).then(f => { saved = f; write('five', f) }).catch(() => {}).then(() => { asking = null; return five() })
}
