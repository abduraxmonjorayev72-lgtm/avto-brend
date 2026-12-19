// Встроенный помощник без ключа AI: когда на сервере нет ANTHROPIC_API_KEY (или AI недоступен),
// чат всё равно отвечает — подбирает машины из каталога по бюджету, кузову, топливу и марке,
// считает рассрочку, рассказывает о доставке и контактах. Ответ — обычный текст с тегами
// [[car:id]], которые чат превращает в карточки машин.
import { SITE } from '../shared/siteConfig.js'
import { monthly } from './store'

const RATE = 24 // yillik %, sahifadagi kalkulyator bilan bir xil

const W = {
  uz: {
    found: (n) => `Katalogimizda mos keladigan ${n} ta mashina topdim:`,
    none: 'Afsuski, bunday mashina hozir katalogda yo‘q. Mana bizdagi eng yaxshi variantlar:',
    top: 'Mana katalogimizdagi mashhur variantlar:',
    closest: 'Bu byudjetga mos mashina hozir yo‘q. Eng yaqin variantlar:',
    hi: 'Salom! 👋 Qanday mashina qidiryapsiz? Byudjet, kuzov turi (sedan, krossover…) yoki markani yozing — mos mashinalarni topib beraman.',
    loan: (p, d, rows) => `**${p}** mashina uchun taxminiy muddatli to‘lov (30% boshlang‘ich to‘lov — ${d}, yillik ${RATE}%):\n${rows}\nAniq shartlar uchun ${SITE.phone} raqamiga qo‘ng‘iroq qiling.`,
    month: (n, m) => `- ${n} oy — oyiga **${m}**`,
    delivery: 'Mashinani evakuatorda to‘g‘ridan-to‘g‘ri uyingiz oldiga olib boramiz 🚚 Buyurtma berishda xaritada nuqtani belgilaysiz, yetkazish narxi va vaqti avtomatik hisoblanadi. Batafsil: «Yetkazish» sahifasida.',
    contact: `📞 ${(SITE.phones || [SITE.phone]).join(', ')}\n📍 ${SITE.address?.uz || ''}\n🕘 ${SITE.hours?.uz || ''}`,
    more: `Batafsil maslahat uchun: ${SITE.phone}`,
    km: 'km',
  },
  ru: {
    found: (n) => `Нашёл в каталоге ${n} подходящих машин:`,
    none: 'К сожалению, такой машины сейчас нет в каталоге. Вот лучшие варианты из наличия:',
    top: 'Вот популярные варианты из нашего каталога:',
    closest: 'В этот бюджет сейчас ничего нет. Ближайшие варианты:',
    hi: 'Здравствуйте! 👋 Какую машину ищете? Напишите бюджет, тип кузова (седан, кроссовер…) или марку — подберу подходящие.',
    loan: (p, d, rows) => `Примерный платёж в рассрочку за машину **${p}** (первый взнос 30% — ${d}, ${RATE}% годовых):\n${rows}\nТочные условия — по телефону ${SITE.phone}.`,
    month: (n, m) => `- ${n} мес. — **${m}** в месяц`,
    delivery: 'Привозим машину на эвакуаторе прямо к вашему дому 🚚 При заказе вы отмечаете точку на карте, стоимость и время доставки считаются автоматически. Подробнее — на странице «Доставка».',
    contact: `📞 ${(SITE.phones || [SITE.phone]).join(', ')}\n📍 ${SITE.address?.ru || ''}\n🕘 ${SITE.hours?.ru || ''}`,
    more: `Подробная консультация: ${SITE.phone}`,
    km: 'км',
  },
  en: {
    found: (n) => `I found ${n} matching cars in our catalog:`,
    none: 'Sorry, there is no such car in the catalog right now. Here are our best options:',
    top: 'Here are popular options from our catalog:',
    closest: 'Nothing fits this budget right now. Closest options:',
    hi: 'Hi! 👋 What car are you looking for? Tell me your budget, body type (sedan, SUV…) or brand and I’ll pick matching cars.',
    loan: (p, d, rows) => `Approximate installment for a **${p}** car (30% down payment — ${d}, ${RATE}% per year):\n${rows}\nFor exact terms call ${SITE.phone}.`,
    month: (n, m) => `- ${n} months — **${m}** per month`,
    delivery: 'We deliver the car on a tow truck right to your door 🚚 When ordering you mark a point on the map; delivery price and time are calculated automatically. More on the «Delivery» page.',
    contact: `📞 ${(SITE.phones || [SITE.phone]).join(', ')}\n📍 ${SITE.address?.en || ''}\n🕘 ${SITE.hours?.en || ''}`,
    more: `For detailed advice call ${SITE.phone}`,
    km: 'km',
  },
}

const BODY = {
  sedan: /sedan|седан/,
  suv: /krossover|crossover|suv|джип|jip|кроссовер|vnedorojnik|внедорожник/,
  hatchback: /xetchbek|hetchbek|hatch|хэтчбек|хетчбек/,
  coupe: /kupe|coupe|купе/,
}
const FUEL = {
  electric: /elektr|electr|электр/,
  hybrid: /gibrid|hybrid|гибрид/,
  diesel: /dizel|diesel|дизел/,
  gas: /\bgaz|metan|propan|газ|метан|пропан|\bgas\b/,
  petrol: /benzin|petrol|бензин/,
}

const money = (n) => '$' + Math.round(n).toLocaleString('en-US')

// «$20 000», «20 ming», «20к», «20 тыс», «20000» → 20000
function budget(q) {
  const m = q.match(/\$?\s*(\d[\d\s.,]*\d|\d)\s*(k\b|к\b|ming|тыс|thousand)?/i)
  if (!m) return 0
  let n = Number(m[1].replace(/[\s.,]/g, ''))
  if (m[2]) n *= 1000
  else if (n > 0 && n < 1000) n *= 1000 // «до 20» — тысячи долларов
  return n >= 2000 && n <= 2000000 ? n : 0
}

function list(cars, L) {
  return cars.slice(0, 4).map((c) => {
    const km = c.mileage ? ` · ${Number(c.mileage).toLocaleString('en-US')} ${L.km}` : ''
    return `- **${c.brand} ${c.model}** — ${c.year}${km} · ${money(c.price)} [[car:${c.id}]]`
  }).join('\n')
}

export function offlineAnswer(question, allCars, lang) {
  const L = W[lang] || W.uz
  const q = String(question || '').toLowerCase()
  const cars = (allCars || []).filter((c) => c && c.stock !== false && c.sale !== 'sold')
  const popular = () => cars.slice().sort((a, b) => (b.year - a.year) || (a.price - b.price))

  if (/^(salom|assalom|привет|здравств|hello|hi\b|hey)/.test(q.trim()) && q.length < 30) return L.hi
  if (/telefon|nomer|raqam|manzil|aloqa|kontakt|телефон|адрес|контакт|phone|address|contact|ish vaqt|график/.test(q)) return L.contact
  if (/yetkaz|evakuator|dostav|доставк|эвакуат|deliver|tow/.test(q)) return L.delivery

  const b = budget(q)
  const brands = [...new Set(cars.map((c) => c.brand))].filter((x) => x && q.includes(String(x).toLowerCase()))
  const models = cars.filter((c) => { const w = String(c.model || '').toLowerCase().split(' ')[0]; return w.length > 2 && q.includes(w) })

  if (/bo.?lib\s*to.?la|to.?lov|muddatli|kredit|oylik|nasiya|рассроч|кредит|ежемесяч|платеж|платёж|installment|loan|monthly/.test(q)) {
    const price = b || models[0]?.price || popular()[0]?.price || 20000
    const down = price * 0.3
    const rows = [12, 24, 36].map((n) => L.month(n, money(monthly(price, down, n, RATE)))).join('\n')
    return L.loan(money(price), money(down), rows)
  }

  let pick = cars
  if (models.length) pick = models
  else if (brands.length) pick = pick.filter((c) => brands.includes(c.brand))
  for (const [k, re] of Object.entries(BODY)) if (re.test(q)) pick = pick.filter((c) => c.body === k)
  for (const [k, re] of Object.entries(FUEL)) if (re.test(q)) pick = pick.filter((c) => c.fuel === k)
  if (/oila|семей|семь|family/.test(q)) pick = pick.filter((c) => c.body !== 'coupe')
  const beforeBudget = pick
  if (b) pick = pick.filter((c) => c.price <= b).sort((x, y) => y.price - x.price) // ближе к бюджету — выше
  else if (/arzon|дешев|недорог|cheap/.test(q)) pick = pick.slice().sort((x, y) => x.price - y.price)
  else if (/yangi|новы|свеж|newest|\bnew\b/.test(q)) pick = pick.slice().sort((x, y) => y.year - x.year)

  const filtered = pick !== cars
  // byudjetga mos yo‘q, lekin shu turdagi mashina bor — eng arzonlarini taklif qilamiz
  if (!pick.length && b && beforeBudget.length) return `${L.closest}\n${list(beforeBudget.slice().sort((x, y) => x.price - y.price), L)}\n\n${L.more}`
  if (!pick.length) return `${L.none}\n${list(popular(), L)}\n\n${L.more}`
  return `${filtered ? L.found(Math.min(pick.length, 4)) : L.top}\n${list(filtered ? pick : popular(), L)}\n\n${L.more}`
}
