// Уведомления покупателю в Telegram о статусе заказа.
// Покупатель на странице отслеживания жмёт «Получать уведомления в Telegram» → открывается бот
// со ссылкой t.me/<бот>?start=o_<номер>_<секрет> → бот запоминает его чат в заказе.
// Когда админ меняет статус — бот пишет покупателю.
import { hasKV, kv, tgApi, esc } from './_lib.js'

const T = {
  uz: {
    linked: (id) => `✅ Bog‘landi! <b>${id}</b> buyurtmangiz holati o‘zgarganda shu yerga xabar yuboraman.`,
    bad: '⚠️ Buyurtma topilmadi yoki havola eskirgan. Saytdagi kuzatish sahifasidan qayta urinib ko‘ring.',
    now: 'Hozirgi holat',
    s: { new: '🕐 Buyurtma qabul qilindi. Operator tez orada qo‘ng‘iroq qiladi.', confirmed: '✅ Operator buyurtmani tasdiqladi. Mashina tayyorlanmoqda.', loading: '🏗 Mashina evakuatorga yuklanmoqda.', onway: '🚚 Evakuator yo‘lda! Haydovchi yetib kelishdan oldin qo‘ng‘iroq qiladi.', done: '🎉 Mashina yetkazildi. Xaridingiz muborak!', cancelled: '❌ Buyurtma bekor qilindi. Savollar bo‘lsa — qo‘ng‘iroq qiling.' },
    order: 'Buyurtma', driver: 'Haydovchi', note: 'Izoh',
  },
  ru: {
    linked: (id) => `✅ Готово! Буду присылать сюда изменения статуса заказа <b>${id}</b>.`,
    bad: '⚠️ Заказ не найден или ссылка устарела. Попробуйте ещё раз со страницы отслеживания на сайте.',
    now: 'Текущий статус',
    s: { new: '🕐 Заказ принят. Оператор скоро позвонит.', confirmed: '✅ Оператор подтвердил заказ. Готовим машину.', loading: '🏗 Машину грузят на эвакуатор.', onway: '🚚 Эвакуатор в пути! Водитель позвонит перед приездом.', done: '🎉 Машина доставлена. Поздравляем с покупкой!', cancelled: '❌ Заказ отменён. Если есть вопросы — позвоните нам.' },
    order: 'Заказ', driver: 'Водитель', note: 'Комментарий',
  },
  en: {
    linked: (id) => `✅ Done! I’ll send status updates for order <b>${id}</b> here.`,
    bad: '⚠️ Order not found or the link has expired. Please try again from the tracking page on the site.',
    now: 'Current status',
    s: { new: '🕐 Order received. An operator will call you soon.', confirmed: '✅ The operator confirmed your order. We are preparing the car.', loading: '🏗 The car is being loaded on the tow truck.', onway: '🚚 The tow truck is on the way! The driver will call before arrival.', done: '🎉 Your car has been delivered. Congratulations!', cancelled: '❌ The order was cancelled. Questions? Give us a call.' },
    order: 'Order', driver: 'Driver', note: 'Note',
  },
}
const L = (o) => T[o?.lang] || T.uz

export function statusMessage(o) {
  const t = L(o)
  let msg = `<b>${t.order} ${esc(o.id)}</b> · ${esc(o.carName || '')}\n\n${t.s[o.status] || t.s.new}`
  if (o.status === 'onway' && (o.driver || o.driverPhone)) msg += `\n\n👤 ${t.driver}: ${esc(o.driver || '')} ${o.driverPhone ? '📞 ' + esc(o.driverPhone) : ''}`
  if (o.note) msg += `\n💬 ${t.note}: ${esc(o.note)}`
  return msg
}

// Сообщение покупателю (если он подключил уведомления)
export async function notifyCustomer(o) {
  if (!o?.tgChat || !process.env.TELEGRAM_BOT_TOKEN) return false
  try { await tgApi('sendMessage', { chat_id: o.tgChat, text: statusMessage(o), parse_mode: 'HTML' }); return true } catch (e) { console.error('notifyCustomer', e.message); return false }
}

// /start o_<id>_<token> — привязать чат к заказу
export async function linkChat(payload, chatId) {
  const m = /^o_([A-Za-z0-9-]{3,40})_([A-Za-z0-9]{6,40})$/.exec(payload || '')
  if (!m || !hasKV()) return { text: T.uz.bad }
  const raw = await kv('HGET', 'order:h', m[1])
  const o = raw ? JSON.parse(raw) : null
  if (!o || !o.token || o.token !== m[2]) return { text: (T[o?.lang] || T.uz).bad }
  o.tgChat = chatId
  await kv('HSET', 'order:h', o.id, JSON.stringify(o))
  const t = L(o)
  return { text: `${t.linked(esc(o.id))}\n\n${t.now}:\n${statusMessage(o)}` }
}

// Имя бота для ссылки t.me/<имя> (кэш на сутки)
let botName = null
export async function getBotUsername() {
  if (process.env.TELEGRAM_BOT_USERNAME) return process.env.TELEGRAM_BOT_USERNAME.replace(/^@/, '')
  if (botName) return botName
  if (!process.env.TELEGRAM_BOT_TOKEN) return ''
  if (hasKV()) { try { const v = await kv('GET', 'tg:botname'); if (v) return (botName = v) } catch {} }
  try {
    botName = (await tgApi('getMe', {})).username || ''
    if (botName && hasKV()) await kv('SET', 'tg:botname', botName, 'EX', 86400)
  } catch { botName = '' }
  return botName
}
