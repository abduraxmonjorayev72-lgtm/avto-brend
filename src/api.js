import { tgInitData } from './telegram'

// Связь сайта с сервером (папка api/). Если сервера нет (например, сайт открыт как простые файлы),
// всё продолжает работать как раньше — данные остаются в браузере.

// Случайный id браузера: лимиты считаются по нему, а не по IP
// (у мобильных операторов сотни людей выходят в интернет с одного IP).
let cid
export function clientId() {
  if (cid) return cid
  try { cid = localStorage.getItem('autodrive.cid') } catch {}
  if (!cid || !/^[a-z0-9]{12,40}$/i.test(cid)) {
    cid = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 20)
    try { localStorage.setItem('autodrive.cid', cid) } catch {}
  }
  return cid
}

export async function api(path, { method = 'GET', body, signal, keepalive } = {}) {
  const r = await fetch('api/' + path, {
    method,
    signal,
    keepalive,
    headers: { 'x-client-id': clientId(), ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  let data = null
  try { data = await r.json() } catch {}
  if (!r.ok) throw Object.assign(new Error(data?.error || String(r.status)), { status: r.status, code: data?.error })
  return data
}

// ---------- Заявки → Telegram, с «исходящими» на случай плохого интернета ----------
const OUTBOX = 'autodrive.outbox'
const readBox = () => { try { return JSON.parse(localStorage.getItem(OUTBOX) || '[]') } catch { return [] } }
const writeBox = (l) => { try { localStorage.setItem(OUTBOX, JSON.stringify(l.slice(-30))) } catch {} }

// { done: true } — заявка ушла (или сервер не настроен и повторять бессмысленно); { done: false } — сохранить для повтора
// { done: true, code: 'car_taken' } — машину уже забронировал другой покупатель
async function deliver(item) {
  try {
    await api('notify', { method: 'POST', body: item, keepalive: JSON.stringify(item).length < 60000 })
    return { done: true, ok: true }
  } catch (e) {
    if (e.status === 409) return { done: true, ok: false, code: e.code || 'car_taken' }
    // нет сервера / не настроен / неверные данные — повторять бессмысленно
    if ([400, 404, 405, 503].includes(e.status)) return { done: true, ok: false, code: e.code }
    return { done: false, ok: false, code: 'offline' }
  }
}

export async function sendLead(type, data) {
  // внутри Telegram прикладываем подписанные данные Telegram: сервер проверит подпись и сам включит уведомления в боте
  const item = { type, data, t: Date.now(), tg: tgInitData() || undefined }
  const r = await deliver(item)
  if (!r.done) writeBox([...readBox(), item])
  return r
}

// При каждом открытии сайта досылаем то, что не ушло (не старше 3 дней)
let flushing = false
export async function flushOutbox() {
  if (flushing) return
  flushing = true
  try {
    const box = readBox().filter((x) => Date.now() - x.t < 3 * 864e5)
    const left = []
    for (const item of box) if (!(await deliver(item)).done) left.push(item)
    writeBox(left)
  } finally { flushing = false }
}
if (typeof window !== 'undefined') {
  setTimeout(flushOutbox, 3000)
  window.addEventListener('online', flushOutbox)
}

// ---------- Геокодирование: сначала наш сервер (кэш, Яндекс), иначе напрямую OSM ----------
export async function reverseGeocode(lat, lng, lang) {
  try {
    // округляем до ~1 м: одинаковые точки берутся из кэша
    const j = await api(`geo?type=reverse&lat=${(+lat).toFixed(5)}&lng=${(+lng).toFixed(5)}&lang=${lang}`)
    if (j?.address) return j.address
  } catch (e) { if (e.status !== 404 && !(e instanceof TypeError)) return '' }
  const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=${lang}&zoom=18`)
  const j = await r.json()
  return j.display_name ? j.display_name.split(',').slice(0, 4).join(',') : ''
}

export async function searchAddress(q, lang) {
  try {
    const j = await api(`geo?type=search&lang=${lang}&q=${encodeURIComponent(q)}`)
    return j?.lat ? { lat: j.lat, lng: j.lng } : null
  } catch (e) { if (e.status !== 404 && !(e instanceof TypeError)) return null }
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=uz&accept-language=${lang}&q=${encodeURIComponent(q)}`)
  const j = await r.json()
  return j[0] ? { lat: +j[0].lat, lng: +j[0].lon } : null
}
