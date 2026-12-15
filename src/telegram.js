// Telegram Mini App: сайт открыт внутри Telegram (кнопка «Saytni ochish» в боте).
// Вне Telegram всё это просто ничего не делает.
const W = typeof window !== 'undefined' ? window.Telegram?.WebApp : null
export const tg = W && W.initData ? W : null          // initData есть только внутри Telegram
export const inTelegram = Boolean(tg)
export const tgUser = tg?.initDataUnsafe?.user || null
export const tgInitData = () => tg?.initData || ''
export const tgName = () => [tgUser?.first_name, tgUser?.last_name].filter(Boolean).join(' ').slice(0, 60)
export const tgLang = () => { const c = String(tgUser?.language_code || '').slice(0, 2); return ['uz', 'ru', 'en'].includes(c) ? c : null }
export const tgDark = () => tg?.colorScheme === 'dark'
const ver = (v) => { try { return tg?.isVersionAtLeast?.(v) } catch { return false } }

export function initTelegram() {
  if (!tg) return
  document.documentElement.classList.add('in-tg')
  try { tg.ready() } catch {}
  try { tg.expand() } catch {}                                       // на весь экран
  try { if (ver('6.1')) { tg.setHeaderColor('#0B0B0B'); tg.setBackgroundColor('#0B0B0B') } } catch {}
  try { if (ver('7.10')) tg.setBottomBarColor('#0B0B0B') } catch {}
  try { if (ver('7.7')) tg.disableVerticalSwipes() } catch {}        // свайп вниз не закрывает приложение при прокрутке
  // внешние ссылки — через Telegram (иначе в мини-приложении они не открываются)
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]')
    if (!a) return
    const href = a.getAttribute('href') || ''
    try {
      if (/^https:\/\/t\.me\//.test(href)) { e.preventDefault(); tg.openTelegramLink(href) }
      else if (/^https?:\/\//.test(href) && !href.startsWith(location.origin)) { e.preventDefault(); tg.openLink(href) }
    } catch {}
  }, true)
}

// Кнопка «Назад» в шапке Telegram
let backHandler = null
export function setBackButton(visible, onBack) {
  if (!tg?.BackButton || !ver('6.1')) return
  try {
    if (backHandler) tg.BackButton.offClick(backHandler)
    backHandler = visible ? onBack : null
    if (visible) { tg.BackButton.onClick(onBack); tg.BackButton.show() } else tg.BackButton.hide()
  } catch {}
}

// Лёгкая вибрация на кнопках (как в настоящих приложениях)
export function haptic(kind = 'light') {
  try { if (!ver('6.1')) return; kind === 'success' || kind === 'error' ? tg.HapticFeedback.notificationOccurred(kind) : tg.HapticFeedback.impactOccurred(kind) } catch {}
}

// Номер телефона из Telegram (пользователь подтверждает в окне Telegram)
export function requestPhone() {
  return new Promise((resolve) => {
    if (!tg || !ver('6.9')) return resolve('')
    try {
      tg.requestContact((ok, res) => {
        const p = res?.responseUnsafe?.contact?.phone_number
        resolve(ok && p ? (String(p).startsWith('+') ? p : '+' + p) : '')
      })
    } catch { resolve('') }
  })
}
export const canRequestPhone = () => Boolean(tg && ver('6.9'))
