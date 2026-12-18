// Приём заявок с сайта: заказ доставки, «перезвоните мне», тест-драйв.
// Каждая заявка сразу приходит в Telegram и сохраняется в базе (видна в админке /#/admin).
import { readBody, send, limitedUser, hasKV, kv, hasTelegram, tgNotify, esc, verifyInitData } from './_lib.js'
import { findCar } from './_catalog.js'
import { SHOWROOM, distanceKm, roadKm, deliveryCost } from '../shared/pricing.js'

const s = (v, n = 300) => (typeof v === 'string' ? v.trim().slice(0, n) : v == null ? '' : String(v).slice(0, n))
const num = (v) => (Number.isFinite(+v) ? +v : 0)
const usd = (n) => '$' + Math.round(num(n)).toLocaleString('en-US').replace(/,/g, ' ')

function clean(type, d = {}) {
  const base = { id: s(d.id, 40).replace(/[^\w-]/g, ''), name: s(d.name, 80), phone: s(d.phone, 30), at: Date.now() }
  if (type === 'order') {
    return {
      ...base, type,
      carId: s(d.carId, 80), carName: s(d.carName, 120), address: s(d.address, 300), entrance: s(d.entrance, 200),
      lat: num(d.point?.lat), lng: num(d.point?.lng), date: s(d.date, 40), slot: s(d.slot, 20), comment: s(d.comment, 500),
      km: num(d.km), cost: num(d.cost), total: num(d.total), lang: s(d.lang, 4),
      // секрет для страницы отслеживания: статус видит только тот, кто оформил заказ
      token: s(d.token, 40).replace(/[^\w]/g, ''),
      status: 'new', history: [{ s: 'new', at: Date.now() }],
    }
  }
  return { ...base, id: base.id || 'L-' + Date.now().toString(36).toUpperCase(), type: 'lead', status: 'new', mode: d.mode === 'drive' ? 'drive' : 'call', car: s(d.car, 120), date: s(d.date, 40), lang: s(d.lang, 4) }
}

function message(o) {
  const tel = o.phone.replace(/[^\d+]/g, '')
  if (o.type === 'order') {
    const day = o.date ? new Date(o.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short', timeZone: 'Asia/Tashkent' }) : ''
    const map = o.lat ? `\n🗺 <a href="https://maps.google.com/?q=${o.lat},${o.lng}">Google</a> · <a href="https://yandex.uz/maps/?pt=${o.lng},${o.lat}&z=17&l=map">Yandex</a>` : ''
    return `🚚 <b>YANGI BUYURTMA ${esc(o.id)}</b>\n\n` +
      `🚗 <b>${esc(o.carName)}</b> — ${usd(o.total - o.cost)}\n` +
      `👤 ${esc(o.name)}\n📞 <a href="tel:${esc(tel)}">${esc(o.phone)}</a>\n` +
      `📍 ${esc(o.address)}${o.entrance ? `\n🏠 ${esc(o.entrance)}` : ''}${map}\n` +
      `🕒 ${esc(day)}, ${esc(o.slot)}\n` +
      `📏 ${o.km} km · yetkazish ${o.cost ? usd(o.cost) : 'bepul'}\n` +
      `💰 <b>Jami: ${usd(o.total)}</b>` +
      (o.tgChat ? `\n✈️ Telegram${o.tgUser ? ' ' + esc(o.tgUser) : ''} (mini app)` : '') +
      (o.comment ? `\n💬 ${esc(o.comment)}` : '')
  }
  const title = o.mode === 'drive' ? '🏁 <b>TEST-DRAYV</b>' : '📞 <b>QO‘NG‘IROQ QILING</b>'
  const when = o.date ? `\n🕒 ${esc(o.date.replace('T', ' '))}` : ''
  const tgl = o.tgChat ? `\n✈️ Telegram${o.tgUser ? ' ' + esc(o.tgUser) : ''}` : ''
  return `${title}${tgl}\n\n👤 ${esc(o.name)}\n📞 <a href="tel:${esc(tel)}">${esc(o.phone)}</a>${o.car ? `\n🚗 ${esc(o.car)}` : ''}${when}`
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' })
  if (!hasTelegram() && !hasKV()) return send(res, 503, { error: 'not_configured' })
  if (await limitedUser(req, 'notify', 6, 600)) return send(res, 429, { error: 'rate_limited' })

  let body
  try { body = await readBody(req, 50_000) } catch { return send(res, 400, { error: 'bad_request' }) }
  const type = body.type === 'order' ? 'order' : 'lead'
  const o = clean(type, body.data)
  if (o.name.length < 2 || o.phone.replace(/\D/g, '').length < 9) return send(res, 400, { error: 'bad_contacts' })
  if (body.website) return send(res, 200, { ok: true }) // ловушка для спам-ботов
  // Заказ из Telegram Mini App: подпись Telegram проверена → покупатель сразу получает статусы в боте
  const tgUser = verifyInitData(body.tg)
  if (tgUser?.id) { o.tgChat = tgUser.id; o.tgUser = tgUser.username ? '@' + String(tgUser.username).slice(0, 40) : '' }

  // Цену заказа считает сервер: название и цена — из каталога, доставка — по точке на карте
  if (o.type === 'order') {
    let car = null
    try { car = await findCar(o.carId) } catch (e) { console.error(e) }
    if (car) {
      const km = o.lat || o.lng ? distanceKm(SHOWROOM, { lat: o.lat, lng: o.lng }) : 0
      o.carName = s(`${car.brand || ''} ${car.model || ''}`, 120)
      o.km = Math.round(roadKm(km) * 10) / 10
      o.cost = deliveryCost(km)
      o.total = num(car.price) + o.cost
    } else if (hasKV()) return send(res, 400, { error: 'no_car' }) // такой машины нет в каталоге
  }

  let saved = false, telegram = false
  if (hasKV()) {
    try {
      // заявка хранится по номеру (чтобы менять статус), а список — это номера по порядку
      if (o.type === 'order' && await kv('HEXISTS', 'order:h', o.id)) return send(res, 200, { ok: true, dup: true }) // повторная отправка
      // Бронь машины: успевает только первый заказ (HSETNX — атомарно), второй получает «машина уже занята»
      if (o.type === 'order' && o.carId) {
        const took = await kv('HSETNX', 'car:status', o.carId, JSON.stringify({ status: 'reserved', orderId: o.id, at: Date.now() }))
        if (!took) return send(res, 409, { error: 'car_taken' })
      }
      await kv('HSET', 'order:h', o.id, JSON.stringify(o))
      await kv('LPUSH', 'orders', o.id)
      await kv('LTRIM', 'orders', 0, 4999)
      saved = true
    } catch (e) { console.error(e) }
  }
  if (hasTelegram()) {
    try { await tgNotify(message(o)); telegram = true } catch (e) { console.error(e) }
  }
  if (!saved && !telegram) return send(res, 502, { error: 'delivery_failed' })
  await bump(o.type === 'order' ? { orders: 1 } : { leads: 1 }) // статистика для владельца
  send(res, 200, { ok: true, saved, telegram })
}
