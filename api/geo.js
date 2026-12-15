// Поиск адреса и адрес по точке на карте — через наш сервер, с кэшем.
// Если задан YANDEX_GEOCODER_KEY — используется Яндекс (лучше знает адреса Узбекистана, без жёстких лимитов).
// Иначе — бесплатный OpenStreetMap Nominatim, но не чаще 1 запроса в секунду (их правило) и с кэшем на 30 дней,
// поэтому даже при большом числе посетителей сервис не заблокирует сайт.
import { send, limitedUser, hasKV, kv, query } from './_lib.js'

const UA = 'AVTOBREND-site/1.0 (car delivery, Tashkent)'
const YLANG = { uz: 'uz_UZ', ru: 'ru_RU', en: 'en_US' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const memCache = new Map()

async function cacheGet(key) {
  if (memCache.has(key)) return memCache.get(key)
  if (!hasKV()) return null
  try { const v = await kv('GET', key); return v ? JSON.parse(v) : null } catch { return null }
}
async function cacheSet(key, val) {
  memCache.set(key, val)
  if (memCache.size > 3000) memCache.delete(memCache.keys().next().value)
  if (hasKV()) { try { await kv('SET', key, JSON.stringify(val), 'EX', 60 * 60 * 24 * 30) } catch {} }
}

// Nominatim разрешает 1 запрос в секунду со всего сайта — общий «замок» в базе
let lastLocal = 0
async function nominatimSlot() {
  for (let i = 0; i < 6; i++) {
    if (hasKV()) {
      try { if (await kv('SET', 'geo:lock', '1', 'NX', 'PX', 1100)) return } catch { break }
    } else if (Date.now() - lastLocal > 1100) { lastLocal = Date.now(); return }
    await sleep(400)
  }
  if (!hasKV()) return
  throw new Error('busy')
}

async function yandex(params) {
  const u = new URL('https://geocode-maps.yandex.ru/1.x/')
  u.search = new URLSearchParams({ apikey: process.env.YANDEX_GEOCODER_KEY, format: 'json', results: '1', ...params })
  const r = await fetch(u)
  if (!r.ok) throw new Error('yandex ' + r.status)
  const g = (await r.json())?.response?.GeoObjectCollection?.featureMember?.[0]?.GeoObject
  if (!g) return null
  const [lng, lat] = g.Point.pos.split(' ').map(Number)
  return { lat, lng, address: g.metaDataProperty?.GeocoderMetaData?.text || g.name }
}

async function nominatim(path, params, lang) {
  await nominatimSlot()
  const u = new URL('https://nominatim.openstreetmap.org/' + path)
  u.search = new URLSearchParams({ format: 'json', 'accept-language': lang, ...params })
  const r = await fetch(u, { headers: { 'User-Agent': UA } })
  if (!r.ok) throw new Error('nominatim ' + r.status)
  return r.json()
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'method' })
  if (await limitedUser(req, 'geo', 30, 60)) return send(res, 429, { error: 'rate_limited' })
  const q = query(req)
  const lang = ['uz', 'ru', 'en'].includes(q.lang) ? q.lang : 'ru'
  const useYandex = Boolean(process.env.YANDEX_GEOCODER_KEY)

  try {
    if (q.type === 'reverse') {
      const lat = +q.lat, lng = +q.lng
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return send(res, 400, { error: 'coords' })
      const key = `geo:r:${lang}:${lat.toFixed(4)},${lng.toFixed(4)}`
      let out = await cacheGet(key)
      if (!out) {
        if (useYandex) out = await yandex({ geocode: `${lng},${lat}`, lang: YLANG[lang], kind: 'house' })
        else {
          const j = await nominatim('reverse', { lat, lon: lng, zoom: 18 }, lang)
          out = j?.display_name ? { address: j.display_name.split(',').slice(0, 4).join(',').trim() } : null
        }
        out = { address: out?.address || '' }
        await cacheSet(key, out)
      }
      return send(res, 200, out, 'public, s-maxage=86400, stale-while-revalidate=604800')
    }

    if (q.type === 'search') {
      const text = String(q.q || '').trim().slice(0, 200)
      if (text.length < 2) return send(res, 400, { error: 'query' })
      const key = `geo:s:${lang}:${text.toLowerCase()}`
      let out = await cacheGet(key)
      if (!out) {
        if (useYandex) out = await yandex({ geocode: text, lang: YLANG[lang], ll: '64.5,41.4', spn: '12,6', rspn: '1' })
        else {
          const j = await nominatim('search', { q: text, limit: 1, countrycodes: 'uz' }, lang)
          out = j?.[0] ? { lat: +j[0].lat, lng: +j[0].lon, address: j[0].display_name } : null
        }
        out = out || { notFound: true }
        await cacheSet(key, out)
      }
      return send(res, 200, out)
    }
    return send(res, 400, { error: 'type' })
  } catch (e) {
    console.error(e)
    return send(res, e.message === 'busy' ? 429 : 502, { error: e.message === 'busy' ? 'busy' : 'upstream' })
  }
}
