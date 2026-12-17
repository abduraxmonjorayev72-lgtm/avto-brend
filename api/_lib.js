// Общие функции для серверных функций (файлы с "_" Vercel не превращает в адреса).
import { timingSafeEqual } from 'crypto'

// ---------- База данных: Upstash Redis (или Vercel KV — это тот же Upstash) ----------
const KV_URL = () => process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
const KV_TOKEN = () => process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
export const hasKV = () => Boolean(KV_URL() && KV_TOKEN())

// kv('SET', 'key', 'value') → результат команды Redis
export async function kv(...cmd) {
  const r = await fetch(KV_URL(), {
    method: 'POST',
    headers: { Authorization: `Bearer ${KV_TOKEN()}`, 'content-type': 'application/json' },
    body: JSON.stringify(cmd),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || j.error) throw new Error('kv: ' + (j.error || r.status))
  return j.result
}

// ---------- Запрос / ответ ----------
export async function readBody(req, limit = 3_000_000) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}')
  let raw = ''
  for await (const chunk of req) {
    raw += chunk
    if (raw.length > limit) throw new Error('too_large')
  }
  return JSON.parse(raw || '{}')
}

export function send(res, code, data, cache = 'no-store') {
  res.statusCode = code
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', cache)
  res.end(JSON.stringify(data))
}

export function getIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '?').split(',')[0].trim()
}

// Мобильные операторы часто дают сотням абонентов ОДИН внешний IP.
// Поэтому строгий лимит считаем по id браузера (x-client-id), а по IP — мягкий, в 20 раз больше.
export function clientId(req) {
  const c = String(req.headers['x-client-id'] || '')
  return /^[a-z0-9]{12,40}$/i.test(c) ? c : ''
}
export async function limitedUser(req, name, max, windowSec) {
  const ip = getIp(req), cid = clientId(req)
  if (await limited(`${name}:ip:${ip}`, max * 20, windowSec)) return true
  return limited(cid ? `${name}:c:${cid}` : `${name}:ip1:${ip}`, cid ? max : max * 3, windowSec)
}

export function query(req) {
  return Object.fromEntries(new URL(req.url, 'http://x').searchParams)
}

// ---------- Ограничение частоты запросов ----------
// С базой — общий счётчик для всех серверов; без базы — в памяти одного сервера.
const mem = new Map()
export async function limited(key, max, windowSec) {
  if (hasKV()) {
    try {
      const k = `rl:${key}:${Math.floor(Date.now() / 1000 / windowSec)}`
      const n = await kv('INCR', k)
      if (n === 1) await kv('EXPIRE', k, windowSec + 5)
      return n > max
    } catch { /* база недоступна — используем память */ }
  }
  const now = Date.now()
  const list = (mem.get(key) || []).filter((t) => now - t < windowSec * 1000)
  list.push(now)
  mem.set(key, list)
  if (mem.size > 5000) for (const [k, v] of mem) if (!v.some((t) => now - t < windowSec * 1000)) mem.delete(k)
  return list.length > max
}

// ---------- Администраторы ----------
// ВЛАДЕЛЕЦ (главный, знаете только вы): OWNER_PASSWORD в настройках Vercel (имя — OWNER_NAME, по умолчанию «Ega»).
//   Может всё: удалять машины, видеть журнал действий, добавлять и удалять помощников.
// ПОМОЩНИКИ (2–3 человека): владелец добавляет их сам в админ-панели (#/admin) — у каждого своё имя и пароль.
//   Могут: добавлять и менять машины, менять статусы заказов. Не могут: удалять машины, видеть журнал, управлять помощниками.
// Старый ADMIN_PASSWORD, если OWNER_PASSWORD не задан, считается паролем владельца.
import { scryptSync, randomBytes } from 'crypto'

const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y) }
export const hashPassword = (password, salt = randomBytes(16).toString('hex')) => `${salt}:${scryptSync(password, salt, 32).toString('hex')}`
const checkHash = (password, stored) => { const [salt, h] = String(stored).split(':'); return Boolean(salt && h) && same(scryptSync(password, salt, 32).toString('hex'), h) }

// Возвращает { name, role: 'owner' | 'helper' } или null
// Вход с сайта: "логин\nпароль". Владелец — OWNER_LOGIN + OWNER_PASSWORD, помощник — своё имя + свой пароль.
// Только пароль (без логина) тоже принимается — для ссылки настройки бота (?setup=).
export async function auth(credential) {
  if (typeof credential !== 'string' || !credential) return null
  const nl = credential.indexOf('\n')
  const login = nl >= 0 ? credential.slice(0, nl).trim() : null
  const password = nl >= 0 ? credential.slice(nl + 1) : credential
  if (!password) return null
  const ownerPass = process.env.OWNER_PASSWORD || process.env.ADMIN_PASSWORD
  const ownerLogin = process.env.OWNER_LOGIN || ''
  const loginOk = login === null || !ownerLogin || same(login.toLowerCase(), ownerLogin.toLowerCase())
  if (ownerPass && loginOk && same(password, ownerPass)) return { name: process.env.OWNER_NAME || ownerLogin || 'Ega', role: 'owner' }
  if (!hasKV()) return null
  try {
    const flat = (await kv('HGETALL', 'admins')) || []
    for (let i = 0; i < flat.length; i += 2) {
      if (login !== null && String(flat[i]).toLowerCase() !== login.toLowerCase()) continue
      let rec; try { rec = JSON.parse(flat[i + 1]) } catch { continue }
      if (rec?.hash && checkHash(password, rec.hash)) return { name: flat[i], role: 'helper' }
    }
  } catch {}
  return null
}

// Журнал действий администраторов (кто что сделал) — последние 500 записей
export async function logAction(who, action, target, extra = '') {
  if (!hasKV()) return
  try {
    await kv('LPUSH', 'admin:log', JSON.stringify({ who, action, target: String(target).slice(0, 120), extra: String(extra).slice(0, 120), at: Date.now() }))
    await kv('LTRIM', 'admin:log', 0, 499)
  } catch {}
}

// ---------- Telegram ----------
export const hasTelegram = () => Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID)

export async function tgApi(method, payload) {
  const r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const j = await r.json().catch(() => ({}))
  if (!j.ok) throw new Error('telegram: ' + (j.description || r.status))
  return j.result
}

// Сообщение во все чаты из TELEGRAM_CHAT_ID (можно несколько через запятую)
export async function tgNotify(text, extra = {}) {
  const ids = String(process.env.TELEGRAM_CHAT_ID || '').split(',').map((s) => s.trim()).filter(Boolean)
  const results = await Promise.allSettled(ids.map((chat_id) => tgApi('sendMessage', { chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true, ...extra })))
  if (!results.some((r) => r.status === 'fulfilled')) throw results[0]?.reason || new Error('telegram: no chats')
}

// Проверка данных Telegram Mini App (initData): подпись HMAC от токена бота.
// Возвращает пользователя Telegram { id, first_name, username, ... } или null, если подпись неверна/устарела.
import { createHmac } from 'crypto'
export function verifyInitData(initData, maxAgeSec = 86400) {
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN
    if (!token || typeof initData !== 'string' || !initData || initData.length > 4096) return null
    const params = new URLSearchParams(initData)
    const hash = params.get('hash')
    if (!hash) return null
    params.delete('hash')
    const check = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n')
    const secretKey = createHmac('sha256', 'WebAppData').update(token).digest()
    const calc = createHmac('sha256', secretKey).update(check).digest('hex')
    if (calc.length !== hash.length || !timingSafeEqual(Buffer.from(calc), Buffer.from(hash))) return null
    if (Date.now() / 1000 - Number(params.get('auth_date') || 0) > maxAgeSec) return null
    return JSON.parse(params.get('user') || 'null')
  } catch { return null }
}

export const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
