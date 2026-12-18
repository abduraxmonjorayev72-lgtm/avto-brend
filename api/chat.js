// Серверная функция AI-консультанта (Vercel: /api/chat; в `npm run dev` её подключает vite.config.js).
// Ключ API хранится только на сервере в переменной окружения ANTHROPIC_API_KEY — в браузер он не попадает.
// Ответ отдаётся потоком (по кусочкам), поэтому текст появляется в чате сразу.

import { buildSystemPrompt, compactCatalog, cleanMessages, LIMITS } from '../shared/aiPrompt.js'
import { limited, limitedUser, hasKV } from './_lib.js'
import { listCars } from './_catalog.js'
import { getUsdRate } from './rate.js'
import { bump } from './_stats.js'

const API_URL = process.env.AI_API_URL || 'https://api.anthropic.com/v1/messages'
const MODEL = process.env.AI_MODEL || 'claude-haiku-5-5' // быстрая и недорогая модель
// Защита от больших счетов: лимиты на одного посетителя и на весь сайт в сутки.
// С базой (Upstash) счётчики общие для всех серверов Vercel.
const PER_MIN = Number(process.env.AI_RATE_PER_MIN || 15)   // вопросов в минуту с одного посетителя
const PER_DAY_IP = Number(process.env.AI_PER_DAY_IP || 150) // вопросов в сутки с одного посетителя
const PER_DAY_ALL = Number(process.env.AI_DAILY_LIMIT || 3000) // вопросов в сутки на весь сайт

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}')
  let raw = ''
  for await (const chunk of req) {
    raw += chunk
    if (raw.length > 200_000) throw new Error('too_large')
  }
  return JSON.parse(raw || '{}')
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Запрос к API с повторами при перегрузке (429 / 5xx / 529)
async function callApi(payload, signal) {
  let last
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch(API_URL, {
      method: 'POST',
      signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(payload),
    })
    if (r.ok) return r
    last = r
    if (![429, 500, 502, 503, 504, 529].includes(r.status)) break
    const wait = Number(r.headers.get('retry-after')) * 1000 || 800 * 2 ** attempt
    await sleep(Math.min(wait, 5000))
  }
  return last
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end() }
  if (req.method !== 'POST') { res.statusCode = 405; return res.end('Method not allowed') }

  const fail = (code, error) => {
    res.statusCode = code
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error }))
  }

  // без ключа отвечает встроенный помощник на сайте — вопрос всё равно считаем
  if (!process.env.ANTHROPIC_API_KEY) { await bump({ ai: 1 }); return fail(503, 'no_key') }

  if (await limitedUser(req, 'ai:m', PER_MIN, 60) || await limitedUser(req, 'ai:d', PER_DAY_IP, 86400)) return fail(429, 'rate_limited')
  if (await limited('ai:all', PER_DAY_ALL, 86400)) return fail(429, 'daily_limit')

  let body
  try { body = await readBody(req) } catch { return fail(400, 'bad_request') }

  const lang = ['uz', 'ru', 'en'].includes(body.lang) ? body.lang : 'ru'
  const messages = cleanMessages(body.messages)
  if (!messages.length) return fail(400, 'empty')
  await bump({ ai: 1 }) // статистика для владельца: сколько вопросов задали AI
  // Каталог для AI берём на сервере (цены из браузера могли подменить); без базы — то, что прислал сайт
  let catalog = body.catalog
  if (hasKV()) { try { catalog = (await listCars()).filter((c) => c.sale !== 'sold') } catch (e) { console.error(e) } }
  const system = buildSystemPrompt(compactCatalog(catalog, lang), lang, (await getUsdRate()).rate)

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 90_000)
  req.on?.('close', () => { if (!res.writableEnded) ctrl.abort() })

  try {
    const r = await callApi({
      model: MODEL,
      max_tokens: LIMITS.maxTokens,
      // cache_control: каталог и правила кэшируются — следующие ответы быстрее и дешевле
      system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
      messages,
      stream: true,
    }, ctrl.signal)

    if (!r.ok) {
      const txt = await r.text().catch(() => '')
      console.error('AI API error', r.status, txt.slice(0, 500))
      return fail(r.status === 429 || r.status === 529 ? 429 : 502, r.status === 401 ? 'bad_key' : 'upstream')
    }

    res.statusCode = 200
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('X-Accel-Buffering', 'no')

    // Разбираем поток событий (SSE) и пересылаем в браузер только текст
    const reader = r.body.getReader()
    const dec = new TextDecoder()
    let buf = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buf += dec.decode(value, { stream: true })
      let i
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const block = buf.slice(0, i)
        buf = buf.slice(i + 2)
        const line = block.split('\n').find((l) => l.startsWith('data:'))
        if (!line) continue
        let ev
        try { ev = JSON.parse(line.slice(5)) } catch { continue }
        if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') res.write(ev.delta.text)
        else if (ev.type === 'error') { console.error('AI stream error', ev.error); res.write('\n\n⚠️') }
      }
    }
    res.end()
  } catch (e) {
    if (!res.headersSent) return fail(504, 'timeout')
    res.end()
  } finally {
    clearTimeout(timer)
  }
}
