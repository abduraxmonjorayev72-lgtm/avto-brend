// Что делают посетители — для владельца в Telegram.
// • Счётчики за день (нужна база Upstash) → вечерний отчёт и команда /stats в боте.
// • Мгновенные уведомления (нужен TELEGRAM_CHAT_ID): кто открыл сайт из бота, кто смотрит какую машину,
//   что добавили в избранное. Имя видно только у тех, кто открыл сайт из Telegram (подпись проверяется).
import { readBody, send, limitedUser, clientId, hasTelegram, tgNotify, esc, verifyInitData } from './_lib.js'
import { findCar } from './_catalog.js'
import { bump, firstToday } from './_stats.js'

const who = (u) => u ? `${esc([u.first_name, u.last_name].filter(Boolean).join(' ').slice(0, 60))}${u.username ? ' @' + esc(String(u.username).slice(0, 40)) : ''}` : 'Mehmon (brauzer)'

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' })
  if (await limitedUser(req, 'track', 60, 60)) return send(res, 429, { error: 'rate_limited' })
  let body
  try { body = await readBody(req, 10_000) } catch { return send(res, 400, { error: 'bad_request' }) }
  const type = ['visit', 'car', 'fav'].includes(body?.type) ? body.type : null
  if (!type) return send(res, 400, { error: 'type' })

  const user = verifyInitData(body.tg)
  const uid = user?.id ? 'tg' + user.id : clientId(req) || null
  const carId = typeof body.carId === 'string' ? body.carId.slice(0, 60) : ''
  const car = carId ? await findCar(carId).catch(() => null) : null
  if (type !== 'visit' && !car) return send(res, 200, { ok: true })
  const carName = car ? `${car.brand || ''} ${car.model || ''}`.trim() : ''

  if (type === 'visit') await bump(user ? { visits: 1, tg: 1 } : { visits: 1 }, uid)
  else if (type === 'car') await bump({ [`car:${carId}`]: 1 }, uid)
  else await bump({ favs: 1, [`fav:${carId}`]: 1 }, uid)

  if (hasTelegram()) {
    let text = null
    // Открыл сайт из бота — один раз в день на человека
    if (type === 'visit' && user && await firstToday(`v:${user.id}`)) text = `👤 <b>Saytni ochdi</b>\n${who(user)}`
    // Смотрит машину — только у знакомых по Telegram (иначе слишком много сообщений), раз в день на машину
    else if (type === 'car' && user && await firstToday(`c:${user.id}:${carId}`)) text = `🚗 <b>Mashinani ko‘ryapti</b>: ${esc(carName)}\n${who(user)}`
    // Избранное — от всех, раз в день на человека и машину
    else if (type === 'fav' && await firstToday(`f:${uid}:${carId}`)) text = `❤️ <b>Sevimlilarga qo‘shdi</b>: ${esc(carName)}\n${who(user)}`
    if (text) { try { await tgNotify(text) } catch (e) { console.error(e) } }
  }
  send(res, 200, { ok: true })
}
