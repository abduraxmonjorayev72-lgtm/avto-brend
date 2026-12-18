// Telegram-бот AVTOBREND.
// • /start → приветствие с картинкой и кнопкой «Saytni ochish» — сайт открывается прямо внутри Telegram (Mini App).
// • Кнопка «AVTOBREND» в меню бота всегда открывает сайт.
// • Заявки с сайта бот присылает администраторам (см. notify.js).
// Настройка один раз: откройте https://ВАШ-САЙТ/api/telegram?setup=ПАРОЛЬ_АДМИНА
import { createHash } from 'crypto'
import { readBody, send, query, auth, tgApi } from './_lib.js'
import { linkChat } from './_orderTg.js'
import { listCars } from './_catalog.js'
import { dayKey, reportText } from './_stats.js'

const secret = () => createHash('sha256').update(String(process.env.TELEGRAM_BOT_TOKEN)).digest('hex').slice(0, 40)
const siteUrl = (req) => (process.env.SITE_URL || `https://${req.headers['x-forwarded-host'] || req.headers.host}`).replace(/\/+$/, '') + '/'

const TEXT = {
  uz: { hi: (n) => `Assalomu alaykum${n ? ", " + n : ""}! 👋\n\n<b>AVTOBREND</b> — mashinani tanlang, xaritada nuqtani belgilang, biz uni evakuatorda uyingiz oldiga olib boramiz 🚚\n\n👇 Saytni ochish uchun tugmani bosing`, btn: '🚗 Saytni ochish' },
  ru: { hi: (n) => `Здравствуйте${n ? ", " + n : ""}! 👋\n\n<b>AVTOBREND</b> — выберите машину, отметьте точку на карте, и мы привезём её на эвакуаторе прямо к дому 🚚\n\n👇 Нажмите кнопку, чтобы открыть сайт`, btn: '🚗 Открыть сайт' },
  en: { hi: (n) => `Hello${n ? ", " + n : ""}! 👋\n\n<b>AVTOBREND</b> — pick a car, mark a point on the map and we deliver it to your door on a tow truck 🚚\n\n👇 Tap the button to open the store`, btn: '🚗 Open the store' },
}

export default async function handler(req, res) {
  if (!process.env.TELEGRAM_BOT_TOKEN) return send(res, 503, { error: 'no_bot_token' })

  // Одноразовая настройка вебхука и кнопки меню
  if (req.method === 'GET') {
    const q = query(req)
    if ((await auth(q.setup))?.role !== 'owner') return send(res, 401, { error: 'open /api/telegram?setup=OWNER_PASSWORD' })
    const url = siteUrl(req)
    try {
      await tgApi('setWebhook', { url: url + 'api/telegram', secret_token: secret(), allowed_updates: ['message'], drop_pending_updates: true })
      await tgApi('setChatMenuButton', { menu_button: { type: 'web_app', text: '🚗 AVTOBREND', web_app: { url } } })
      await tgApi('setMyDescription', { description: 'AVTOBREND — mashinani tanlang, xaritada nuqtani belgilang, biz uni evakuatorda uyingiz oldiga olib boramiz. «Start» ni bosing 👇' }).catch(() => {})
      await tgApi('setMyShortDescription', { short_description: 'Avtomobillar uyingizgacha yetkazib beriladi 🚚' }).catch(() => {})
      await tgApi('setMyCommands', { commands: [{ command: 'start', description: 'AVTOBREND' }, { command: 'stats', description: 'Bugungi statistika' }, { command: 'id', description: 'Chat ID' }] })
      const me = await tgApi('getMe', {})
      return send(res, 200, { ok: true, bot: '@' + me.username, site: url, next: 'Botga /start yozing. Buyurtmalar kelishi uchun /id yuborib, chiqqan raqamni TELEGRAM_CHAT_ID ga yozing.' })
    } catch (e) { return send(res, 502, { error: e.message }) }
  }

  if (req.method !== 'POST') return send(res, 405, { error: 'method' })
  if (req.headers['x-telegram-bot-api-secret-token'] !== secret()) return send(res, 401, { error: 'secret' })

  let up
  try { up = await readBody(req, 200_000) } catch { return send(res, 200, { ok: true }) }
  const msg = up?.message
  if (!msg?.chat?.id) return send(res, 200, { ok: true })

  const text = String(msg.text || '').trim()
  const code = String(msg.from?.language_code || '').slice(0, 2)
  const L = TEXT[code === 'uz' ? 'uz' : code === 'en' ? 'en' : code === 'ru' ? 'ru' : 'uz']
  // имя без букв (например «.») не пишем — просто «Здравствуйте!»
  const rawName = String(msg.from?.first_name || '').replace(/[<>&]/g, '').trim().slice(0, 40)
  const name = /\p{L}/u.test(rawName) ? rawName : ''

  try {
    const deep = /^\/start\s+(o_\S+)/.exec(text)
    if (deep) {
      // покупатель подключает уведомления о своём заказе
      const r = await linkChat(deep[1], msg.chat.id)
      await tgApi('sendMessage', { chat_id: msg.chat.id, text: r.text, parse_mode: 'HTML', reply_markup: { inline_keyboard: [[{ text: L.btn, web_app: { url: siteUrl(req) } }]] } })
    } else if (text.startsWith('/stats')) {
      // статистика за сегодня — только владельцу и помощникам (их чаты в TELEGRAM_CHAT_ID)
      const owners = String(process.env.TELEGRAM_CHAT_ID || '').split(',').map((s) => s.trim())
      let reply = 'Bu buyruq faqat do‘kon egasi uchun.'
      if (owners.includes(String(msg.chat.id))) {
        const cars = await listCars().catch(() => [])
        reply = await reportText(dayKey(), (id) => { const c = cars.find((x) => x.id === id); return c ? `${c.brand} ${c.model}` : id })
      }
      await tgApi('sendMessage', { chat_id: msg.chat.id, text: reply, parse_mode: 'HTML' })
    } else if (text.startsWith('/id')) {
      await tgApi('sendMessage', { chat_id: msg.chat.id, text: `Chat ID: <code>${msg.chat.id}</code>`, parse_mode: 'HTML' })
    } else {
      // приветствие с картинкой и кнопкой «Saytni ochish» — сайт открывается прямо в Telegram (Mini App)
      const markup = { inline_keyboard: [[{ text: L.btn, web_app: { url: siteUrl(req) } }]] }
      try {
        await tgApi('sendPhoto', { chat_id: msg.chat.id, photo: siteUrl(req) + 'og.jpg', caption: L.hi(name), parse_mode: 'HTML', reply_markup: markup })
      } catch {
        await tgApi('sendMessage', { chat_id: msg.chat.id, text: L.hi(name), parse_mode: 'HTML', reply_markup: markup })
      }
    }
  } catch (e) { console.error(e) }
  send(res, 200, { ok: true }) // Telegram всегда получает 200, иначе будет слать повторно
}
