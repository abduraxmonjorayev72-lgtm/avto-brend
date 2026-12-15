// Курс доллара Центрального банка Узбекистана (cbu.uz). Обновляется сам, кэш — 6 часов.
import { send, hasKV, kv } from './_lib.js'
import { SITE } from '../shared/siteConfig.js'

let mem = null
export async function getUsdRate() {
  if (mem && Date.now() - mem.at < 6 * 3600e3) return mem
  if (hasKV()) { try { const v = await kv('GET', 'rate:usd'); if (v) { const j = JSON.parse(v); if (Date.now() - j.at < 6 * 3600e3) return (mem = j) } } catch {} }
  try {
    const r = await fetch('https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/', { headers: { 'User-Agent': 'AVTOBREND-site/1.0' } })
    const j = await r.json()
    const rate = parseFloat(String(j?.[0]?.Rate || '').replace(',', '.'))
    if (!(rate > 1000 && rate < 100000)) throw new Error('bad rate')
    mem = { rate, date: j[0].Date || '', at: Date.now(), source: 'cbu.uz' }
    if (hasKV()) { try { await kv('SET', 'rate:usd', JSON.stringify(mem), 'EX', 7 * 86400) } catch {} }
    return mem
  } catch (e) {
    console.error('rate', e.message)
    return mem || { rate: SITE.usdRateFallback, date: '', at: Date.now(), source: 'fallback' }
  }
}

export default async function handler(req, res) {
  const r = await getUsdRate()
  send(res, 200, { rate: r.rate, date: r.date, source: r.source }, r.source === 'fallback' ? 'public, s-maxage=300' : 'public, s-maxage=21600, stale-while-revalidate=86400')
}
