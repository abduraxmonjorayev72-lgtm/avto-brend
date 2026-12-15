// Фото машин, загруженные администратором. Адрес содержит версию (&v=...),
// поэтому браузер и CDN кэшируют фото навсегда, а база почти не нагружается.
import { send, hasKV, kv, query } from './_lib.js'

export default async function handler(req, res) {
  if (!hasKV()) return send(res, 404, { error: 'not_found' })
  const id = String(query(req).id || '').slice(0, 120)
  if (!id) return send(res, 400, { error: 'id' })
  try {
    const data = await kv('HGET', 'carimg', id)
    const m = typeof data === 'string' && data.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/)
    if (!m) return send(res, 404, { error: 'not_found' }, 'public, s-maxage=60')
    const buf = Buffer.from(m[2], 'base64')
    res.statusCode = 200
    res.setHeader('Content-Type', m[1])
    res.setHeader('Content-Length', buf.length)
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    res.end(buf)
  } catch (e) { console.error(e); send(res, 502, { error: 'db' }) }
}
