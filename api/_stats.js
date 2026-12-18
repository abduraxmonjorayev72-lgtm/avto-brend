// Статистика сайта для владельца (в Telegram): счётчики за день в базе Upstash.
// Без базы счётчики не хранятся — работают только мгновенные уведомления (track.js).
import { hasKV, kv, esc } from './_lib.js'

// День по Ташкенту (UTC+5): «2026-12-18»
export const dayKey = (t = Date.now()) => new Date(t + 5 * 3600 * 1000).toISOString().slice(0, 10)

// bump({ visits: 1, 'car:gentra': 1 }) — прибавить к счётчикам сегодняшнего дня
export async function bump(fields, uniqueId) {
  if (!hasKV()) return
  const key = `stats:${dayKey()}`
  try {
    await Promise.all([
      ...Object.entries(fields).map(([f, n]) => kv('HINCRBY', key, f, n)),
      uniqueId ? kv('PFADD', key + ':u', uniqueId) : null,
      kv('EXPIRE', key, 60 * 86400),
      uniqueId ? kv('EXPIRE', key + ':u', 60 * 86400) : null,
    ])
  } catch (e) { console.error('stats', e) }
}

// Один раз за день на ключ (чтобы не слать одно и то же уведомление много раз)
const seenMem = new Map()
export async function firstToday(key) {
  const k = `seen:${dayKey()}:${key}`
  if (hasKV()) {
    try { return Boolean(await kv('SET', k, '1', 'NX', 'EX', 86400)) } catch { /* без базы — память */ }
  }
  if (seenMem.has(k)) return false
  seenMem.set(k, 1)
  if (seenMem.size > 5000) seenMem.delete(seenMem.keys().next().value)
  return true
}

// Текст отчёта за день для Telegram
export async function reportText(day = dayKey(), carName = (id) => id) {
  if (!hasKV()) return '📊 Statistika uchun baza (Upstash) ulanmagan.'
  const key = `stats:${day}`
  const [flat, uniq] = await Promise.all([kv('HGETALL', key), kv('PFCOUNT', key + ':u')])
  const s = {}
  for (let i = 0; i < (flat || []).length; i += 2) s[flat[i]] = Number(flat[i + 1]) || 0
  const top = (prefix) => Object.entries(s).filter(([k]) => k.startsWith(prefix)).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const cars = top('car:'), favs = top('fav:')
  const line = (list) => list.map(([k, n], i) => `${i + 1}. ${esc(carName(k.split(':')[1]))} — ${n}`).join('\n')
  return `📊 <b>AVTOBREND — ${day}</b>\n\n` +
    `👥 Kirganlar: <b>${uniq || 0}</b> kishi (${s.visits || 0} marta)\n` +
    `✈️ Telegram orqali: <b>${s.tg || 0}</b>\n` +
    `🤖 AI'ga savollar: <b>${s.ai || 0}</b>\n` +
    `❤️ Sevimlilarga qo‘shildi: <b>${s.favs || 0}</b>\n` +
    `📞 Qo‘ng‘iroq so‘rovlari: <b>${s.leads || 0}</b>\n` +
    `🛒 Buyurtmalar: <b>${s.orders || 0}</b>` +
    (cars.length ? `\n\n🚗 <b>Eng ko‘p ko‘rilgan:</b>\n${line(cars)}` : '') +
    (favs.length ? `\n\n❤️ <b>Eng ko‘p yoqtirilgan:</b>\n${line(favs)}` : '')
}
