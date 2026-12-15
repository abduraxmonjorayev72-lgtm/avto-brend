// Статус заказа для покупателя (страница «Отслеживание»).
// Видит только тот, у кого есть секретный token заказа (он хранится в браузере покупателя).
import { send, hasKV, kv, query, limitedUser } from './_lib.js'
import { getBotUsername } from './_orderTg.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'method' })
  if (!hasKV()) return send(res, 503, { error: 'not_configured' })
  if (await limitedUser(req, 'order', 60, 600)) return send(res, 429, { error: 'rate_limited' })
  const q = query(req)
  const id = String(q.id || '').slice(0, 40), token = String(q.token || '').slice(0, 40)
  if (!id || !token) return send(res, 400, { error: 'params' })
  try {
    const raw = await kv('HGET', 'order:h', id)
    const o = raw ? JSON.parse(raw) : null
    if (!o || !o.token || o.token !== token) return send(res, 404, { error: 'not_found' })
    send(res, 200, { id: o.id, status: o.status || 'new', history: o.history || [], driver: o.driver || '', driverPhone: o.driverPhone || '', note: o.note || '', tg: Boolean(o.tgChat), bot: await getBotUsername() })
  } catch (e) { console.error(e); send(res, 502, { error: 'db' }) }
}
