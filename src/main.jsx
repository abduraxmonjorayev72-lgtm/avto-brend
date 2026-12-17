// Точка входа. Внутри Telegram сначала загружаем Telegram SDK, потом сайт (boot.jsx).
// В обычном браузере SDK не нужен — сайт стартует сразу, без лишнего запроса к telegram.org.
const SDK = 'https://telegram.org/js/telegram-web-app.js?59'

function insideTelegram() {
  try {
    if (/tgWebApp/.test(location.hash + location.search)) return true // Telegram передаёт данные в адресе
    if (window.TelegramWebviewProxy || window.external?.notify) return true // мобильный Telegram
    if (window.parent !== window) return true // Telegram Web (сайт во фрейме)
    if (sessionStorage.getItem('__telegram__initParams')) return true // перезагрузка внутри Telegram
  } catch {}
  return false
}

function loadSdk() {
  return new Promise((done) => {
    const s = document.createElement('script')
    s.src = SDK
    s.onload = s.onerror = () => done() // нет сети до telegram.org — сайт всё равно откроется
    setTimeout(done, 4000)
    document.head.appendChild(s)
  })
}

// Telegram открывает сайт с адресом вида «#tgWebAppData=...». SDK уже прочитал эти данные,
// а для сайта (HashRouter) это неизвестная страница → 404. Убираем их из адреса и открываем главную.
function cleanTelegramHash() {
  const h = location.hash
  let next = null
  if (/^#\/?tgWebApp/.test(h)) next = '#/'                       // «#tgWebAppData=...» → главная
  else if (/[?&]tgWebApp/.test(h)) next = h.slice(0, h.search(/[?&]tgWebApp/)) // «#/catalog?tgWebApp...» → «#/catalog»
  if (next !== null) history.replaceState(null, '', location.pathname + location.search + next)
}

;(insideTelegram() ? loadSdk() : Promise.resolve()).then(() => { cleanTelegramHash(); return import('./boot.jsx') })
