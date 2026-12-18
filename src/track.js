// Сообщает серверу, что делают посетители (для владельца в Telegram): вход на сайт,
// просмотр машины, добавление в избранное. Ошибки молча игнорируются — сайт от этого не зависит.
import { api } from './api'
import { tgInitData } from './telegram'

const sent = new Set()
export function track(type, carId) {
  const key = type + ':' + (carId || '')
  if (sent.has(key)) return // одно и то же за один заход — один раз
  sent.add(key)
  api('track', { method: 'POST', body: { type, carId, tg: tgInitData() }, keepalive: true }).catch(() => {})
}

// Вход на сайт — один раз за сеанс (обновление страницы не считается новым входом)
export function trackVisit() {
  try { if (sessionStorage.getItem('autodrive.visit')) return; sessionStorage.setItem('autodrive.visit', '1') } catch {}
  track('visit')
}
