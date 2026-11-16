// Zero-dependency server: serves Vite's dist/ and a tiny JSON API.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const PORT = process.env.PORT || 8080
const DIST = join(import.meta.dirname, 'dist')
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
}

const api = {
  'GET /api/health': () => ({ ok: true, time: new Date().toISOString() }),
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  const handler = api[`${req.method} ${url.pathname}`]
  if (handler) {
    res.writeHead(200, { 'content-type': 'application/json' })
    return res.end(JSON.stringify(await handler(req, url)))
  }
  if (url.pathname.startsWith('/api/')) {
    res.writeHead(404, { 'content-type': 'application/json' })
    return res.end('{"error":"not found"}')
  }
  const path = normalize(url.pathname).replace(/^(\.\.[/\\])+/, '')
  let file = join(DIST, path.endsWith('/') ? 'index.html' : path)
  let body = await readFile(file).catch(() => null)
  if (!body) body = await readFile((file = join(DIST, 'index.html'))).catch(() => null) // SPA fallback
  if (!body) { res.writeHead(404); return res.end('not built') }
  const cache = file.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache'
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': cache })
  res.end(body)
}).listen(PORT, () => console.log(`listening on :${PORT}`))
