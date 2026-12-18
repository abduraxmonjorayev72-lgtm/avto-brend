import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useStore, usd } from '../store'
import { buildSystemPrompt, compactCatalog, cleanMessages } from '../../shared/aiPrompt.js'
import { clientId } from '../api'
import { SITE } from '../../shared/siteConfig.js'
import { getRate } from '../store'
import { offlineAnswer } from '../aiOffline'
import './AiChat.css'

// AI-консультант AVTOBREND: отвечает только на вопросы об автомобилях.
// Работает через серверную функцию /api/chat (ключ хранится на сервере).
// В предпросмотре Claude использует встроенный доступ к Claude (claude.use('sample')).

const T = {
  uz: {
    fab: 'AI maslahatchi', title: 'AVTOBREND AI', sub: 'Faqat avtomobillar bo‘yicha · 24/7',
    hello: 'Salom! Men AVTOBREND AI maslahatchisiman 🚗 Mashina tanlash, narxlar, muddatli to‘lov, ta’mirlash, hujjatlar — avtomobil haqidagi istalgan savolingizga javob beraman.',
    ph: 'Mashina haqida savol bering…', send: 'Yuborish', stop: 'To‘xtatish', clear: 'Yangi suhbat', close: 'Yopish', retry: 'Qayta urinish',
    thinking: 'Yozmoqda', open: 'Ochish',
    tips: ['$20 000 gacha oilaviy mashina tavsiya qiling', 'Camry 70 va Sonata — qaysi biri yaxshi?', '$30 000 mashinaga oylik to‘lov qancha?', 'Ishlatilgan mashinani qanday tekshirish kerak?', 'Motor moyini qachon almashtirish kerak?'],
    err: { no_key: 'AI hali sozlanmagan: serverda ANTHROPIC_API_KEY yozilmagan.', rate_limited: 'Juda ko‘p so‘rov. Bir daqiqadan keyin qayta urinib ko‘ring.', daily_limit: `Bugungi AI limiti tugadi. Ertaga yoki ${SITE.phone} raqamiga qo‘ng‘iroq qiling.`, bad_key: 'AI kaliti noto‘g‘ri. Sozlamalarni tekshiring.', offline: 'AI serveriga ulanib bo‘lmadi. Internetni tekshiring yoki keyinroq urinib ko‘ring.', any: 'Javob olishda xatolik. Qayta urinib ko‘ring.' },
  },
  ru: {
    fab: 'AI-консультант', title: 'AVTOBREND AI', sub: 'Только про автомобили · 24/7',
    hello: 'Здравствуйте! Я AI-консультант AVTOBREND 🚗 Подбор машины, цены, рассрочка, ремонт, документы — отвечу на любой вопрос об автомобилях.',
    ph: 'Задайте вопрос об авто…', send: 'Отправить', stop: 'Стоп', clear: 'Новый диалог', close: 'Закрыть', retry: 'Повторить',
    thinking: 'Печатает', open: 'Открыть',
    tips: ['Посоветуйте семейную машину до $20 000', 'Camry 70 или Sonata — что лучше?', 'Какой платёж в рассрочку за авто $30 000?', 'Как проверить б/у машину перед покупкой?', 'Когда менять масло в двигателе?'],
    err: { no_key: 'AI ещё не настроен: на сервере не указан ANTHROPIC_API_KEY.', rate_limited: 'Слишком много запросов. Попробуйте через минуту.', daily_limit: `Дневной лимит AI исчерпан. Попробуйте завтра или позвоните ${SITE.phone}.`, bad_key: 'Неверный ключ AI. Проверьте настройки.', offline: 'Не удалось связаться с AI-сервером. Проверьте интернет или попробуйте позже.', any: 'Ошибка при получении ответа. Попробуйте ещё раз.' },
  },
  en: {
    fab: 'AI advisor', title: 'AVTOBREND AI', sub: 'Cars only · 24/7',
    hello: 'Hi! I’m the AVTOBREND AI advisor 🚗 Choosing a car, prices, installments, repair, paperwork — ask me anything about cars.',
    ph: 'Ask anything about cars…', send: 'Send', stop: 'Stop', clear: 'New chat', close: 'Close', retry: 'Retry',
    thinking: 'Typing', open: 'Open',
    tips: ['Recommend a family car under $20,000', 'Camry 70 or Sonata — which is better?', 'Monthly payment for a $30,000 car?', 'How to inspect a used car?', 'When should I change engine oil?'],
    err: { no_key: 'AI is not configured yet: ANTHROPIC_API_KEY is missing on the server.', rate_limited: 'Too many requests. Please try again in a minute.', daily_limit: `Today’s AI limit is reached. Try tomorrow or call ${SITE.phone}.`, bad_key: 'Invalid AI key. Check the settings.', offline: 'Could not reach the AI server. Check your connection or try later.', any: 'Something went wrong. Please try again.' },
  },
}

const KEY = 'autodrive.ai.v1'
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }

// --- встроенный Claude (только в предпросмотре на claude.ai) ---
let samplePromise
function getSample() {
  if (!samplePromise) {
    samplePromise = typeof window !== 'undefined' && window.claude?.use
      ? Promise.race([window.claude.use('sample').catch(() => null), new Promise((r) => setTimeout(() => r(null), 15000))])
      : Promise.resolve(null)
  }
  return samplePromise
}

async function askServer({ messages, lang, catalog, signal, onText }) {
  let r
  try {
    r = await fetch('api/chat', { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-client-id': clientId() }, body: JSON.stringify({ messages, lang, catalog }) })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw Object.assign(new Error('offline'), { code: 'offline' })
  }
  if (!r.ok) {
    let code = r.status === 404 ? 'no_key' : 'any'
    try { code = (await r.json()).error || code } catch {}
    throw Object.assign(new Error(code), { code })
  }
  const reader = r.body.getReader()
  const dec = new TextDecoder()
  let text = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    text += dec.decode(value, { stream: true })
    onText(text)
  }
  return text
}

async function askEmbedded(sample, { messages, lang, catalog, signal, onText }) {
  const system = buildSystemPrompt(compactCatalog(catalog, lang), lang, getRate())
  const input = messages.map((m, i) => i === 0 ? { ...m, content: `${system}\n\n---\nCustomer message:\n${m.content}` } : m)
  try {
    const res = await sample(input, { signal, cache: false, modelTier: 'quick', onText: ({ text }) => onText(text) })
    return res.text
  } catch (e) {
    if (signal.aborted) throw Object.assign(new Error('abort'), { name: 'AbortError' })
    throw Object.assign(new Error(e.code || 'any'), { code: e.code === 'rate_limited' ? 'rate_limited' : 'any' })
  }
}

// --- отображение ответа: **жирный**, списки, [[car:id]] → карточка ---
function Inline({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((p, i) => p.startsWith('**') && p.endsWith('**') && p.length > 4 ? <b key={i}>{p.slice(2, -2)}</b> : p)
}

function Answer({ text, cars, onNav }) {
  const linked = []
  const clean = text.replace(/\[\[car:([^\]\s]+)\]\]/g, (_, id) => {
    const c = cars.find((x) => x.id === id)
    if (c && !linked.includes(c)) linked.push(c)
    return ''
  }).replace(/\[\[car:[^\]]*$/, '') // недописанный тег во время печати
  const lines = clean.split('\n')
  const blocks = []
  let list = null
  lines.forEach((ln, i) => {
    const m = ln.match(/^\s*(?:[-•*]|\d+[.)])\s+(.*)/)
    if (m) { (list ||= []).push(<li key={i}><Inline text={m[1]} /></li>); return }
    if (list) { blocks.push(<ul key={'u' + i}>{list}</ul>); list = null }
    const t = ln.replace(/^#+\s*/, '').trim()
    if (t) blocks.push(<p key={i}><Inline text={t} /></p>)
  })
  if (list) blocks.push(<ul key="u-end">{list}</ul>)
  return (
    <>
      {blocks}
      {linked.length > 0 && (
        <div className="ai-cars">
          {linked.slice(0, 4).map((c) => (
            <Link key={c.id} to={`/car/${c.id}`} className="ai-car" onClick={onNav}>
              <img src={c.img} alt="" loading="lazy" />
              <span><small>{c.brand}</small><b>{c.model}</b><em>{usd(c.price)} · {c.year}</em></span>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}

export default function AiChat() {
  const { lang } = useI18n()
  const L = T[lang] || T.ru
  const { cars } = useStore()
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState(load)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const ctrl = useRef(null)
  const listRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(msgs.slice(-40))) } catch {} }, [msgs])
  useEffect(() => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight }, [msgs, open, err, busy])
  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 50) }, [open])
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  useEffect(() => () => ctrl.current?.abort(), [])

  const run = async (history) => {
    const messages = cleanMessages(history)
    if (!messages.length) return
    setErr(null)
    setBusy(true)
    const ac = new AbortController()
    ctrl.current = ac
    setMsgs([...history, { role: 'assistant', content: '' }])
    const onText = (text) => setMsgs((m) => { const n = m.slice(); n[n.length - 1] = { role: 'assistant', content: text }; return n })
    try {
      const sample = await getSample()
      const args = { messages, lang, catalog: cars, signal: ac.signal, onText }
      let text
      try {
        text = sample ? await askEmbedded(sample, args) : await askServer(args)
      } catch (e) {
        // AI на сервере не настроен или недоступен — отвечает встроенный помощник по каталогу
        if (e.name === 'AbortError' || !['no_key', 'bad_key', 'offline', 'upstream', 'timeout', 'any'].includes(e.code)) throw e
        text = offlineAnswer(messages[messages.length - 1]?.content, cars, lang)
      }
      if (!text.trim()) throw Object.assign(new Error('any'), { code: 'any' })
      onText(text)
    } catch (e) {
      if (e.name === 'AbortError' || ac.signal.aborted) {
        setMsgs((m) => (m[m.length - 1]?.content ? m : m.slice(0, -1)))
      } else {
        setMsgs((m) => (m[m.length - 1]?.role === 'assistant' && !m[m.length - 1].content ? m.slice(0, -1) : m))
        setErr(e.code || 'any')
      }
    } finally {
      setBusy(false)
      ctrl.current = null
    }
  }

  const send = (text) => {
    const q = (text ?? input).trim()
    if (!q || busy) return
    setInput('')
    run([...msgs, { role: 'user', content: q.slice(0, 2000) }])
  }
  const retry = () => {
    const base = msgs[msgs.length - 1]?.role === 'assistant' ? msgs.slice(0, -1) : msgs
    run(base)
  }
  const reset = () => { ctrl.current?.abort(); setMsgs([]); setErr(null) }

  return (
    <>
      <button className={`ai-fab ${open ? 'is-open' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={L.fab}>
        <span className="ai-fab-ic">AI</span>
        <span className="ai-fab-t">{L.fab}</span>
      </button>

      {open && (
        <section className="ai-panel" role="dialog" aria-label={L.title}>
          <header className="ai-head">
            <div className="ai-ava">AI</div>
            <div className="ai-ttl"><b>{L.title}</b><small><i />{L.sub}</small></div>
            <button className="ai-ib" onClick={reset} title={L.clear} aria-label={L.clear}>↺</button>
            <button className="ai-ib" onClick={() => setOpen(false)} title={L.close} aria-label={L.close}>✕</button>
          </header>

          <div className="ai-list" ref={listRef}>
            <div className="ai-msg bot"><p>{L.hello}</p></div>
            {msgs.length === 0 && (
              <div className="ai-tips">
                {L.tips.map((tp) => <button key={tp} onClick={() => send(tp)}>{tp}</button>)}
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`ai-msg ${m.role === 'user' ? 'me' : 'bot'}`}>
                {m.role === 'user'
                  ? <p>{m.content}</p>
                  : m.content
                    ? <Answer text={m.content} cars={cars} onNav={() => { if (window.innerWidth < 700) setOpen(false) }} />
                    : <p className="ai-typing">{L.thinking}<span>.</span><span>.</span><span>.</span></p>}
              </div>
            ))}
            {err && (
              <div className="ai-err">
                <span>{L.err[err] || L.err.any}</span>
                {err !== 'no_key' && err !== 'daily_limit' && <button onClick={retry}>{L.retry}</button>}
              </div>
            )}
          </div>

          <form className="ai-form" onSubmit={(e) => { e.preventDefault(); send() }}>
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              maxLength={2000}
              placeholder={L.ph}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            />
            {busy
              ? <button type="button" className="ai-send stop" onClick={() => ctrl.current?.abort()} aria-label={L.stop} title={L.stop}>■</button>
              : <button className="ai-send" disabled={!input.trim()} aria-label={L.send} title={L.send}>➤</button>}
          </form>
        </section>
      )}
    </>
  )
}
