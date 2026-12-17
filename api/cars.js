// Общий каталог для всех посетителей.
// GET  — машины, добавленные/изменённые администратором, и id удалённых.
// POST — сохранить / удалить машину (нужен пароль администратора ADMIN_PASSWORD).
import { readBody, send, getIp, limited, hasKV, kv, auth, hashPassword, logAction } from './_lib.js'
import { notifyCustomer } from './_orderTg.js'

// Фото хранятся отдельно (api/img.js), а в каталоге — только короткая ссылка.
// Так каталог весит килобайты, а не мегабайты, и кэшируется на CDN Vercel.

const s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '')
const num = (v, max = 1e9) => Math.min(Math.max(Number.isFinite(+v) ? +v : 0, 0), max)

function cleanCar(c = {}) {
  const okImg = (x) => typeof x === 'string' && (x.startsWith('data:image/') || /^https:\/\//.test(x) || /^cars\/[\w.-]+$/.test(x) || /^api\/img\?id=[\w%.~-]+&v=\d+$/.test(x)) ? x.slice(0, 1_500_000) : ''
  const img = okImg(c.img)
  const imgs = (Array.isArray(c.imgs) ? c.imgs : []).map(okImg).filter(Boolean).slice(0, 9)
  return {
    id: s(c.id, 80).replace(/[^\wЀ-ӿ-]/g, '-'),
    brand: s(c.brand, 40), model: s(c.model, 60), img, imgs, city: s(c.city, 40),
    price: num(c.price), year: num(c.year, 2100), mileage: num(c.mileage), engine: s(c.engine, 40), hp: num(c.hp, 3000),
    fuel: s(c.fuel, 20), gear: s(c.gear, 20), body: s(c.body, 20), color: s(c.color, 20), stock: c.stock !== false,
    desc: { ru: s(c.desc?.ru, 600), uz: s(c.desc?.uz, 600), en: s(c.desc?.en, 600) },
    updatedAt: Date.now(),
  }
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    if (!hasKV()) return send(res, 503, { error: 'not_configured' })
    try {
      const [flat, deleted, st] = await Promise.all([kv('HGETALL', 'cars'), kv('SMEMBERS', 'cars:deleted'), kv('HGETALL', 'car:status')])
      const status = {}
      for (let i = 0; i < (st || []).length; i += 2) { try { status[st[i]] = JSON.parse(st[i + 1]).status } catch {} }
      const cars = []
      for (let i = 0; i < (flat || []).length; i += 2) { try { cars.push(JSON.parse(flat[i + 1])) } catch {} }
      // CDN Vercel отдаёт каталог из кэша: база получает ~1 запрос в 15 сек, сколько бы ни было посетителей
      return send(res, 200, { cars, deleted: deleted || [], status }, 'public, max-age=0, s-maxage=15, stale-while-revalidate=600')
    } catch (e) { console.error(e); return send(res, 502, { error: 'db' }) }
  }

  if (req.method !== 'POST') return send(res, 405, { error: 'method' })
  const ip = getIp(req)
  // общий предохранитель (активная работа админа — это сотни действий, поэтому лимит большой);
  // подбор пароля ограничен отдельно ниже — 10 ошибок в час
  if (await limited('admin:' + ip, 600, 600)) return send(res, 429, { error: 'rate_limited' })

  let body
  try { body = await readBody(req, 4_400_000) } catch { return send(res, 413, { error: 'too_large' }) }
  // Защита от подбора пароля: не больше 10 ошибок в час с одного IP
  const badKey = 'badpass:' + ip
  if (hasKV()) { try { if (+(await kv('GET', `rl:${badKey}:${Math.floor(Date.now() / 3600000)}`)) >= 10) return send(res, 429, { error: 'rate_limited' }) } catch {} }
  const me = await auth(body.password)
  const who = me?.name
  if (!me) {
    await limited(badKey, 10, 3600)
    return send(res, 401, { error: 'bad_password' })
  }

  try {
    // вход работает и без базы (пароль владельца — в настройках Vercel); остальное хранится в базе
    if (body.action === 'check') return send(res, 200, { ok: true, name: who, role: me.role, db: hasKV() })
    if (!hasKV()) return send(res, 503, { error: 'not_configured' })
    // только владелец: удаление, журнал, помощники
    const ownerOnly = ['delete', 'log', 'helpers', 'helper_add', 'helper_del']
    if (ownerOnly.includes(body.action) && me.role !== 'owner') return send(res, 403, { error: 'owner_only' })
    if (body.action === 'helpers') {
      const flat = (await kv('HGETALL', 'admins')) || []
      const list = []
      for (let i = 0; i < flat.length; i += 2) { try { const r = JSON.parse(flat[i + 1]); list.push({ name: flat[i], addedAt: r.addedAt }) } catch {} }
      return send(res, 200, { helpers: list })
    }
    if (body.action === 'helper_add') {
      const name = s(body.name, 40).replace(/[:,]/g, '')
      const pass = typeof body.newPassword === 'string' ? body.newPassword : ''
      if (name.length < 2) return send(res, 400, { error: 'name' })
      if (pass.length < 8) return send(res, 400, { error: 'weak_password' })
      if ((await auth(pass))) return send(res, 400, { error: 'password_taken' })
      const count = ((await kv('HKEYS', 'admins')) || []).length
      if (count >= 10 && !(await kv('HEXISTS', 'admins', name))) return send(res, 400, { error: 'too_many' })
      await kv('HSET', 'admins', name, JSON.stringify({ hash: hashPassword(pass), addedAt: Date.now() }))
      await logAction(who, 'helper_add', name)
      return send(res, 200, { ok: true })
    }
    if (body.action === 'helper_del') {
      const name = s(body.name, 40)
      await kv('HDEL', 'admins', name)
      await logAction(who, 'helper_del', name)
      return send(res, 200, { ok: true })
    }
    if (body.action === 'log') {
      const list = (await kv('LRANGE', 'admin:log', 0, 149)) || []
      return send(res, 200, { log: list.map((x) => { try { return JSON.parse(x) } catch { return null } }).filter(Boolean) })
    }
    if (body.action === 'carstatus') {
      // ручная смена: в продаже / забронирована / продана
      const id = s(body.id, 80)
      if (!id || !['sale', 'reserved', 'sold'].includes(body.status)) return send(res, 400, { error: 'status' })
      if (body.status === 'sale') await kv('HDEL', 'car:status', id)
      else await kv('HSET', 'car:status', id, JSON.stringify({ status: body.status, orderId: '', at: Date.now(), by: who }))
      await logAction(who, 'carstatus', s(body.name, 120) || id, body.status)
      return send(res, 200, { ok: true })
    }
    if (body.action === 'save') {
      const car = cleanCar(body.car)
      if (!car.id || !car.brand || !car.model || !car.price) return send(res, 400, { error: 'required' })
      // кто добавил и кто последним менял
      let prev = null
      try { prev = JSON.parse((await kv('HGET', 'cars', car.id)) || 'null') } catch {}
      car.createdBy = prev?.createdBy || (prev || body.isNew === false ? '' : who)
      car.updatedBy = who
      // каждое новое фото — отдельной записью; в каталоге остаются короткие ссылки
      const all = [car.img, ...car.imgs]
      for (let i = 0; i < all.length; i++) {
        if (!all[i].startsWith('data:image/')) continue
        const key = i === 0 ? car.id : `${car.id}~${i}~${car.updatedAt.toString(36)}`
        await kv('HSET', 'carimg', key, all[i])
        all[i] = `api/img?id=${encodeURIComponent(key)}&v=${car.updatedAt}`
      }
      car.img = all[0] || ''
      car.imgs = all.slice(1)
      // удаляем старые фото, которые админ убрал
      const used = new Set(all.map((u) => decodeURIComponent((u.match(/^api\/img\?id=([^&]+)/) || [])[1] || '')))
      const stale = ((await kv('HKEYS', 'carimg')) || []).filter((k) => k.startsWith(car.id + '~') && !used.has(k))
      if (stale.length) await kv('HDEL', 'carimg', ...stale)
      await logAction(who, prev || body.isNew === false ? 'edit' : 'add', `${car.brand} ${car.model}`, car.id)
      await kv('HSET', 'cars', car.id, JSON.stringify(car))
      await kv('SREM', 'cars:deleted', car.id)
      return send(res, 200, { ok: true, car })
    }
    if (body.action === 'delete') {
      const id = s(body.id, 80)
      if (!id) return send(res, 400, { error: 'required' })
      await kv('HDEL', 'cars', id)
      await kv('HDEL', 'carimg', id)
      await kv('HDEL', 'car:status', id)
      // дополнительные фото этой машины
      const keys = (await kv('HKEYS', 'carimg')) || []
      const extra = keys.filter((k) => k.startsWith(id + '~'))
      if (extra.length) await kv('HDEL', 'carimg', ...extra)
      await kv('SADD', 'cars:deleted', id)
      await logAction(who, 'delete', s(body.name, 120) || id, id)
      return send(res, 200, { ok: true })
    }
    if (body.action === 'orders') {
      const list = (await kv('LRANGE', 'orders', 0, Math.min(num(body.limit) || 300, 1000) - 1)) || []
      const ids = list.filter((x) => !String(x).startsWith('{'))
      const rows = ids.length ? await kv('HMGET', 'order:h', ...ids) : []
      const byId = Object.fromEntries(ids.map((id, i) => [id, rows[i]]))
      const orders = list.map((x) => { try { return JSON.parse(String(x).startsWith('{') ? x : byId[x]) } catch { return null } }).filter(Boolean)
      return send(res, 200, { orders: orders.map(({ token, tgChat, ...o }) => ({ ...o, tg: Boolean(tgChat) })) })
    }
    if (body.action === 'status') {
      const STATUSES = ['new', 'confirmed', 'loading', 'onway', 'done', 'cancelled']
      const id = s(body.id, 40)
      if (!STATUSES.includes(body.status)) return send(res, 400, { error: 'status' })
      const raw = await kv('HGET', 'order:h', id)
      if (!raw) return send(res, 404, { error: 'not_found' })
      const o = JSON.parse(raw)
      // FIX: сначала сравниваем со старым статусом, потом меняем (иначе история и уведомления не записывались)
      const changed = (o.status || 'new') !== body.status
      o.status = body.status
      o.history = changed ? [...(o.history || []), { s: body.status, at: Date.now(), by: who }].slice(-20) : (o.history || [])
      o.updatedBy = who
      if (body.driver !== undefined) o.driver = s(body.driver, 60)
      if (body.driverPhone !== undefined) o.driverPhone = s(body.driverPhone, 30)
      if (body.note !== undefined) o.note = s(body.note, 300)
      await kv('HSET', 'order:h', id, JSON.stringify(o))
      // машина заказа: доставлен → «продана», отменён → снова в продаже, иначе — «забронирована»
      if (o.type === 'order' && o.carId) {
        let cur = null
        try { cur = JSON.parse((await kv('HGET', 'car:status', o.carId)) || 'null') } catch {}
        const mine = !cur || cur.orderId === o.id
        if (mine) {
          if (o.status === 'cancelled') await kv('HDEL', 'car:status', o.carId)
          else await kv('HSET', 'car:status', o.carId, JSON.stringify({ status: o.status === 'done' ? 'sold' : 'reserved', orderId: o.id, at: Date.now() }))
        }
      }
      // покупатель получает сообщение в Telegram, если подключил уведомления (и статус действительно сменился)
      const told = changed ? await notifyCustomer(o) : false
      await logAction(who, 'status', id, body.status + (body.driver ? ' · ' + s(body.driver, 60) : ''))
      const { token, tgChat, ...pub } = o
      return send(res, 200, { ok: true, order: { ...pub, tg: Boolean(tgChat) }, told })
    }
    return send(res, 400, { error: 'action' })
  } catch (e) { console.error(e); return send(res, 502, { error: 'db' }) }
}
