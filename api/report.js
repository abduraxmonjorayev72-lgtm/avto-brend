// Вечерний отчёт владельцу в Telegram (каждый день в 21:00 по Ташкенту — см. "crons" в vercel.json).
// Vercel вызывает этот адрес сам. Если задан CRON_SECRET, чужие вызовы отклоняются;
// в любом случае отчёт уходит не чаще одного раза в день.
import { send, hasKV, kv, hasTelegram, tgNotify } from './_lib.js'
import { listCars } from './_catalog.js'
import { dayKey, reportText } from './_stats.js'

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.authorization !== `Bearer ${secret}`) return send(res, 401, { error: 'auth' })
  if (!hasTelegram() || !hasKV()) return send(res, 503, { error: 'not_configured' })
  const day = dayKey()
  if (!await kv('SET', `report:sent:${day}`, '1', 'NX', 'EX', 2 * 86400)) return send(res, 200, { ok: true, already: true })
  const cars = await listCars().catch(() => [])
  const name = (id) => { const c = cars.find((x) => x.id === id); return c ? `${c.brand} ${c.model}` : id }
  try { await tgNotify(await reportText(day, name)) } catch (e) { console.error(e); return send(res, 502, { error: 'telegram' }) }
  send(res, 200, { ok: true })
}
