export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
// The other games share this address, so everything saved here starts with price: and nothing else is ever changed.
export const read = <T>(k: string, or: T): T => { try { return JSON.parse(localStorage.getItem('price:' + k) ?? 'null') ?? or } catch { return or } }
export const write = (k: string, v: unknown) => { try { localStorage.setItem('price:' + k, JSON.stringify(v)) } catch { /* private mode: play on without saving */ } }
