// Каталог машин на сервере: стартовый каталог (src/data/cars.js) + машины администратора из базы.
// Используется там, где нельзя верить данным из браузера: цена заказа (notify.js) и каталог для AI (chat.js).
import { hasKV, kv } from './_lib.js'
import { SEED_CARS } from '../src/data/cars.js'

let cache = null // { at, list } — короткий кэш, чтобы не дёргать базу на каждый вопрос AI

// Весь каталог с полем sale: 'sale' | 'reserved' | 'sold'. Без базы — только стартовый каталог.
export async function listCars() {
  if (cache && Date.now() - cache.at < 30_000) return cache.list
  let own = [], gone = new Set(), status = {}
  if (hasKV()) {
    const [flat, deleted, st] = await Promise.all([kv('HGETALL', 'cars'), kv('SMEMBERS', 'cars:deleted'), kv('HGETALL', 'car:status')])
    for (let i = 0; i < (flat || []).length; i += 2) { try { own.push(JSON.parse(flat[i + 1])) } catch {} }
    gone = new Set(deleted || [])
    for (let i = 0; i < (st || []).length; i += 2) { try { status[st[i]] = JSON.parse(st[i + 1]).status } catch {} }
  }
  const ownIds = new Set(own.map((c) => c.id))
  const list = [
    ...own.filter((c) => !SEED_CARS.some((x) => x.id === c.id)),
    ...SEED_CARS.filter((c) => !gone.has(c.id)).map((c) => (ownIds.has(c.id) ? own.find((o) => o.id === c.id) : c)),
  ].map((c) => ({ ...c, sale: status[c.id] || 'sale' }))
  cache = { at: Date.now(), list }
  return list
}

// Одна машина: из базы (свежая), иначе из стартового каталога. null — нет такой или удалена.
export async function findCar(id) {
  if (!id) return null
  if (hasKV()) {
    const [raw, gone] = await Promise.all([kv('HGET', 'cars', id), kv('SISMEMBER', 'cars:deleted', id)])
    if (+gone) return null
    if (raw) { try { return JSON.parse(raw) } catch { return null } }
  }
  return SEED_CARS.find((c) => c.id === id) || null
}
