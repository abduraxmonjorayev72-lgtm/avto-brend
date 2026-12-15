// Statistika (ixtiyoriy). .env yoki Vercel sozlamalarida yozing:
//   VITE_YM_ID=12345678        — Yandex Metrika
//   VITE_GA_ID=G-XXXXXXXXXX    — Google Analytics
// Yozilmasa — hech narsa yuklanmaydi.
const env = (typeof import.meta !== 'undefined' && import.meta.env) || {}
const YM = env.VITE_YM_ID, GA = env.VITE_GA_ID
let started = false

function addScript(src) {
  const s = document.createElement('script')
  s.async = true
  s.src = src
  document.head.appendChild(s)
}

export function initAnalytics() {
  if (started || typeof window === 'undefined') return
  started = true
  if (YM) {
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments) }
    window.ym.l = Date.now()
    addScript('https://mc.yandex.ru/metrika/tag.js')
    window.ym(YM, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, defer: true })
  }
  if (GA) {
    window.dataLayer = window.dataLayer || []
    window.gtag = function () { window.dataLayer.push(arguments) }
    addScript('https://www.googletagmanager.com/gtag/js?id=' + GA)
    window.gtag('js', new Date())
    window.gtag('config', GA, { send_page_view: false })
  }
}

// Сайт одностраничный: каждое открытие раздела отправляем как просмотр страницы
export function trackPage(path, title) {
  const url = location.origin + location.pathname + '#' + path
  if (YM && window.ym) window.ym(YM, 'hit', url, { title })
  if (GA && window.gtag) window.gtag('event', 'page_view', { page_location: url, page_title: title })
}

// Цели: заказ, заявка (видно в отчётах, сколько людей оформили)
export function goal(name) {
  if (YM && window.ym) window.ym(YM, 'reachGoal', name)
  if (GA && window.gtag) window.gtag('event', name)
}
