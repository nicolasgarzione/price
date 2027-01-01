// Private review page for the home network. Never deploy this. Usage: npm run review
import fs from 'node:fs'
import http from 'node:http'
import { BANK, problems, summary } from './check.mjs'
const page = new URL('./index.html', import.meta.url), load = () => JSON.parse(fs.readFileSync(BANK, 'utf8'))
const FIELDS = ['name', 'context', 'price', 'reveal'], STATUS = ['candidate', 'approved', 'rejected']
http.createServer((req, res) => {
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store' }); res.end(typeof body === 'string' ? body : JSON.stringify(body)) }
  if (req.method === 'GET' && req.url === '/') return send(200, fs.readFileSync(page, 'utf8'), 'text/html')
  if (req.method === 'GET' && req.url === '/items') { const items = load(); return send(200, { items, ...summary(items) }) }
  // Asking for JSON means another website can't quietly post here.
  if (req.method !== 'POST' || req.url !== '/save' || req.headers['content-type'] !== 'application/json') return send(404, { error: 'Not found' })
  let text = ''; req.on('data', d => { text += d; if (text.length > 1e4) req.destroy() })
  req.on('end', () => {
    try {
      const change = JSON.parse(text), items = load(), it = items.find(i => i.id === change.id); if (!it) return send(404, { error: 'No such item' })
      for (const f of FIELDS) if (f in change) it[f] = f === 'price' ? Number(change[f]) : String(change[f]).trim()
      const bad = problems(it, items); if (bad.length && change.status !== 'rejected') return send(400, { error: bad.join(', ') })
      if (STATUS.includes(change.status)) it.status = change.status
      fs.writeFileSync(new URL('./items.tmp', BANK), JSON.stringify(items, null, 1)); fs.renameSync(new URL('./items.tmp', BANK), BANK)
      send(200, { item: it, ...summary(items) })
    } catch { send(400, { error: 'Bad request' }) }
  })
}).listen(process.env.PORT ?? 5210, '0.0.0.0', () => console.log('review page ready'))
