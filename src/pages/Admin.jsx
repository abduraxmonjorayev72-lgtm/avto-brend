import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n, fmtDate } from '../i18n'
import { useStore, usd } from '../store'
import { saleT } from '../sale'

// Вход администратора (адрес сайта + #/admin) и список заявок с сайта.
const ST = {
  uz: { new: 'Yangi', confirmed: 'Tasdiqlandi', loading: 'Yuklanmoqda', onway: 'Yo‘lda', done: 'Yetkazildi', cancelled: 'Bekor', driver: 'Haydovchi (ism, raqam)', dphone: 'Haydovchi telefoni', save: 'Saqlash', all: 'Hammasi', active: 'Faol' },
  ru: { new: 'Новый', confirmed: 'Подтверждён', loading: 'Погрузка', onway: 'В пути', done: 'Доставлен', cancelled: 'Отменён', driver: 'Водитель (имя, номер авто)', dphone: 'Телефон водителя', save: 'Сохранить', all: 'Все', active: 'Активные' },
  en: { new: 'New', confirmed: 'Confirmed', loading: 'Loading', onway: 'On the way', done: 'Delivered', cancelled: 'Cancelled', driver: 'Driver (name, plate)', dphone: 'Driver phone', save: 'Save', all: 'All', active: 'Active' },
}
const STATUSES = ['new', 'confirmed', 'loading', 'onway', 'done', 'cancelled']

// Строка заказа: статус меняется одной кнопкой — покупатель сразу видит его на странице отслеживания
function OrderStatus({ o, S, onSaved, adminCall }) {
  const { setSaleStatus } = useStore()
  const [driver, setDriver] = useState(o.driver || '')
  const [dphone, setDphone] = useState(o.driverPhone || '')
  const [busy, setBusy] = useState(false)
  const save = (status) => {
    setBusy(true)
    adminCall({ action: 'status', id: o.id, status, driver, driverPhone: dphone })
      .then((j) => onSaved(j.order)).catch(() => {}).finally(() => setBusy(false))
    // машина заказа: «Yetkazildi» → продана, «Bekor» → снова в продаже
    if (o.carId) setSaleStatus((m) => { const n = { ...(m || {}) }; if (status === 'cancelled') delete n[o.carId]; else n[o.carId] = status === 'done' ? 'sold' : 'reserved'; return n })
  }
  return (
    <div className="admin-status">
      <div className="seg">
        {STATUSES.map((st) => <button key={st} type="button" disabled={busy} className={(o.status || 'new') === st ? 'on' : ''} onClick={() => save(st)}>{S[st]}</button>)}
      </div>
      <div className="admin-driver">
        <input className="input" placeholder={S.driver} value={driver} onChange={(e) => setDriver(e.target.value)} />
        <input className="input" placeholder={S.dphone} inputMode="tel" value={dphone} onChange={(e) => setDphone(e.target.value)} />
        <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => save(o.status || 'new')}>{S.save}</button>
      </div>
    </div>
  )
}

const RT = {
  uz: { owner: 'Ega', helper: 'Yordamchi', you: 'Siz', helpers: 'Yordamchilar', helpersP: 'Yordamchilar mashina qo‘sha va o‘zgartira oladi, buyurtma holatini o‘zgartira oladi. O‘chirish, jurnal va yordamchilarni boshqarish — faqat sizda.', name: 'Login (ismi)', pass: 'Paroli (kamida 8 belgi)', add: '+ Qo‘shish', del: 'O‘chirish', none: 'Hozircha yordamchi yo‘q', log: 'Kim nima qildi', logNone: 'Hozircha yozuv yo‘q', errName: 'Ismni yozing', errWeak: 'Parol kamida 8 belgi bo‘lsin', errTaken: 'Bu parol band — boshqasini o‘ylang', errMany: 'Ko‘pi bilan 10 ta yordamchi', confirmDel: 'Yordamchini o‘chirasizmi? U endi kira olmaydi.',
    act: { add: 'mashina qo‘shdi', edit: 'mashinani o‘zgartirdi', delete: 'mashinani o‘chirdi', status: 'buyurtma holatini o‘zgartirdi', helper_add: 'yordamchi qo‘shdi', helper_del: 'yordamchini o‘chirdi', carstatus: 'mashina holatini o‘zgartirdi' } },
  ru: { owner: 'Владелец', helper: 'Помощник', you: 'Вы', helpers: 'Помощники', helpersP: 'Помощники могут добавлять и менять машины, менять статусы заказов. Удаление, журнал и управление помощниками — только у вас.', name: 'Логин (имя)', pass: 'Пароль (минимум 8 символов)', add: '+ Добавить', del: 'Удалить', none: 'Помощников пока нет', log: 'Кто что сделал', logNone: 'Записей пока нет', errName: 'Укажите имя', errWeak: 'Пароль — минимум 8 символов', errTaken: 'Этот пароль занят — придумайте другой', errMany: 'Не больше 10 помощников', confirmDel: 'Удалить помощника? Он больше не сможет войти.',
    act: { add: 'добавил машину', edit: 'изменил машину', delete: 'удалил машину', status: 'изменил статус заказа', helper_add: 'добавил помощника', helper_del: 'удалил помощника', carstatus: 'изменил статус машины' } },
  en: { owner: 'Owner', helper: 'Helper', you: 'You', helpers: 'Helpers', helpersP: 'Helpers can add and edit cars and change order statuses. Deleting, the log and managing helpers are yours only.', name: 'Login (name)', pass: 'Password (at least 8 characters)', add: '+ Add', del: 'Remove', none: 'No helpers yet', log: 'Who did what', logNone: 'No entries yet', errName: 'Enter a name', errWeak: 'Password must be at least 8 characters', errTaken: 'This password is taken — choose another', errMany: 'Up to 10 helpers', confirmDel: 'Remove this helper? They will no longer be able to sign in.',
    act: { add: 'added a car', edit: 'edited a car', delete: 'deleted a car', status: 'changed an order status', helper_add: 'added a helper', helper_del: 'removed a helper', carstatus: 'changed a car status' } },
}

// Только для владельца: помощники (у каждого свой пароль) и журнал действий
function OwnerTools({ lang, adminCall }) {
  const R = RT[lang] || RT.ru
  const [helpers, setHelpers] = useState([])
  const [log, setLog] = useState([])
  const [name, setName] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')
  const load = () => {
    adminCall({ action: 'helpers' }).then((j) => setHelpers(j.helpers || [])).catch(() => {})
    adminCall({ action: 'log' }).then((j) => setLog(j.log || [])).catch(() => {})
  }
  useEffect(load, [])
  const add = (e) => {
    e.preventDefault(); setErr('')
    adminCall({ action: 'helper_add', name: name.trim(), newPassword: pass })
      .then(() => { setName(''); setPass(''); load() })
      .catch((e2) => setErr({ name: R.errName, weak_password: R.errWeak, password_taken: R.errTaken, too_many: R.errMany }[e2.code] || e2.code || 'error'))
  }
  const del = (n) => { if (confirm(R.confirmDel)) adminCall({ action: 'helper_del', name: n }).then(load).catch(() => {}) }
  return (
    <>
      <h2 className="h2 mt">{R.helpers}</h2>
      <p className="muted">{R.helpersP}</p>
      <form className="panel admin-helper-form" onSubmit={add}>
        <input className="input" placeholder={R.name} value={name} onChange={(e) => setName(e.target.value)} />
        <input className="input" type="text" autoComplete="off" placeholder={R.pass} value={pass} onChange={(e) => setPass(e.target.value)} />
        <button className="btn btn-primary">{R.add}</button>
        {err && <p className="err">{err}</p>}
      </form>
      <div className="admin-list">
        {helpers.length === 0 && <p className="muted">{R.none}</p>}
        {helpers.map((h) => (
          <div key={h.name} className="panel admin-helper"><b>👤 {h.name}</b><span className="muted small">{h.addedAt ? new Date(h.addedAt).toLocaleDateString('ru-RU') : ''}</span><button className="mini danger" onClick={() => del(h.name)}>✕ {R.del}</button></div>
        ))}
      </div>
      <h2 className="h2 mt">{R.log}</h2>
      <div className="admin-log">
        {log.length === 0 && <p className="muted">{R.logNone}</p>}
        {log.map((l, i) => (
          <p key={i}><b>{l.who}</b> {R.act[l.action] || l.action}: {l.target}{l.extra && l.action === 'carstatus' ? ` → ${saleT(lang)[l.extra] || l.extra}` : ''}{l.extra && l.action === 'status' ? ` → ${(ST[lang] || ST.ru)[l.extra.split(' · ')[0]] || l.extra}${l.extra.includes(' · ') ? ' · ' + l.extra.split(' · ').slice(1).join(' · ') : ''}` : ''} <span className="muted small">· {new Date(l.at).toLocaleString(lang === 'en' ? 'en-GB' : 'ru-RU')}</span></p>
        ))}
      </div>
    </>
  )
}

// Забронированные и проданные машины: статус можно вернуть вручную
function SaleList({ lang }) {
  const { allCars, setCarSale, notify } = useStore()
  const SL = saleT(lang)
  const list = allCars.filter((c) => c.sale !== 'sale')
  return (
    <>
      <h2 className="h2 mt">{SL.list}</h2>
      <div className="admin-list">
        {list.length === 0 && <p className="muted">{SL.none}</p>}
        {list.map((c) => (
          <div key={c.id} className="panel admin-helper">
            <img className="admin-thumb" src={c.img} alt="" />
            <b>{c.brand} {c.model}</b><span className="muted small">{usd(c.price)}</span>
            <select className="input admin-sale" value={c.sale} onChange={(e) => setCarSale(c.id, e.target.value, `${c.brand} ${c.model}`).catch((er) => notify('⚠️ ' + (er.code || er.message)))}>
              {['sale', 'reserved', 'sold'].map((v) => <option key={v} value={v}>{SL[v]}</option>)}
            </select>
          </div>
        ))}
      </div>
    </>
  )
}

export const ADMIN_T = {
  uz: { title: 'Admin panel', login: 'Login', pass: 'Parol', enter: 'Kirish', wrong: 'Login yoki parol noto‘g‘ri', many: 'Juda ko‘p urinish — 1 soatdan keyin qayta urinib ko‘ring', fail: 'Server bilan bog‘lanib bo‘lmadi', local: 'Baza (Upstash) hali ulanmagan: buyurtmalar, yordamchilar va jurnal ishlamaydi, qo‘shilgan mashinalar faqat shu brauzerda saqlanadi. Ulash: Vercel → Storage → Upstash (SOZLASH.md, 3-bo‘lim).', orders: 'So‘nggi buyurtma va arizalar', none: 'Hozircha arizalar yo‘q', out: 'Chiqish', add: '+ Avto qo‘shish', refresh: 'Yangilash', order: 'Buyurtma', call: 'Qo‘ng‘iroq', drive: 'Test-drayv', needLogin: 'Bu sahifa faqat admin uchun' },
  ru: { title: 'Админ-панель', login: 'Логин', pass: 'Пароль', enter: 'Войти', wrong: 'Неверный логин или пароль', many: 'Слишком много попыток — попробуйте через час', fail: 'Не удалось связаться с сервером', local: 'База (Upstash) ещё не подключена: заказы, помощники и журнал не работают, добавленные машины хранятся только в этом браузере. Подключение: Vercel → Storage → Upstash (SOZLASH.md, раздел 3).', orders: 'Последние заказы и заявки', none: 'Заявок пока нет', out: 'Выйти', add: '+ Добавить авто', refresh: 'Обновить', order: 'Заказ', call: 'Звонок', drive: 'Тест-драйв', needLogin: 'Эта страница только для администратора' },
  en: { title: 'Admin panel', login: 'Login', pass: 'Password', enter: 'Sign in', wrong: 'Wrong login or password', many: 'Too many attempts — try again in an hour', fail: 'Could not reach the server', local: 'The database (Upstash) is not connected yet: orders, helpers and the log do not work, added cars are stored only in this browser. Connect it: Vercel → Storage → Upstash (SOZLASH.md, section 3).', orders: 'Latest orders and requests', none: 'No requests yet', out: 'Sign out', add: '+ Add car', refresh: 'Refresh', order: 'Order', call: 'Call back', drive: 'Test drive', needLogin: 'This page is for the administrator only' },
}

export function AdminLogin({ note }) {
  const { lang } = useI18n()
  const A = ADMIN_T[lang] || ADMIN_T.ru
  const { login } = useStore()
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErr('')
    try { await login(user, pass) } catch (e2) { setErr(e2.status === 401 ? A.wrong : e2.status === 429 ? A.many : A.fail) } finally { setBusy(false) }
  }
  return (
    <form className="panel admin-login" onSubmit={submit}>
      {note && <p className="muted">{note}</p>}
      <label className="fld">{A.login}<input className="input" type="text" autoComplete="username" autoCapitalize="off" spellCheck="false" value={user} onChange={(e) => setUser(e.target.value)} autoFocus /></label>
      <label className="fld">{A.pass}<input className="input" type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} /></label>
      {err && <p className="err">{err}</p>}
      <button className="btn btn-primary btn-block" disabled={busy || !user.trim() || !pass}>{A.enter}</button>
    </form>
  )
}

export default function Admin() {
  const { lang } = useI18n()
  const A = ADMIN_T[lang] || ADMIN_T.ru
  const { server, adminPass, adminCall, logout, adminInfo } = useStore()
  const R = RT[lang] || RT.ru
  const [orders, setOrders] = useState(null)
  const [err, setErr] = useState('')
  const [filter, setFilter] = useState('active')
  const S = ST[lang] || ST.ru

  const load = () => {
    setErr('')
    adminCall({ action: 'orders', limit: 200 }).then((j) => setOrders(j.orders || [])).catch((e) => setErr(e.status === 401 ? A.wrong : A.fail))
  }
  useEffect(() => { if (server && adminPass) load() }, [server, adminPass])

  return (
    <section className="sec page-top admin">
      <h1 className="h1">{A.title}</h1>
      {!adminPass ? <AdminLogin />
        : !server ? (
          <>
            <p className="admin-who">{R.you}: <b>{adminInfo?.name || '—'}</b> · {adminInfo?.role === 'owner' ? '👑 ' + R.owner : R.helper}</p>
            <p className="panel muted">{A.local}</p>
            <div className="admin-bar">
              <Link to="/add" className="btn btn-primary">{A.add}</Link>
              <button className="btn btn-ghost" onClick={logout}>{A.out}</button>
            </div>
            <SaleList lang={lang} />
          </>
        ) : (
          <>
            <p className="admin-who">{R.you}: <b>{adminInfo?.name || '—'}</b> · {adminInfo?.role === 'owner' ? '👑 ' + R.owner : R.helper}</p>
            <div className="admin-bar">
              <Link to="/add" className="btn btn-primary">{A.add}</Link>
              <button className="btn btn-ghost" onClick={load}>↻ {A.refresh}</button>
              <button className="btn btn-ghost" onClick={logout}>{A.out}</button>
            </div>
            <h2 className="h2">{A.orders}</h2>
            {err && <p className="err">{err}</p>}
            {orders && orders.length === 0 && <p className="muted">{A.none}</p>}
            <div className="seg admin-filter">
              {['active', 'all'].map((f) => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{S[f]}</button>)}
            </div>
            <div className="admin-list">
              {(orders || []).filter((o) => filter === 'all' || !['done', 'cancelled'].includes(o.status)).map((o, i) => (
                <article key={o.id + '-' + i} className="panel admin-row">
                  <div className="admin-type">{o.type === 'order' ? `🚚 ${A.order} ${o.id}` : o.mode === 'drive' ? `🏁 ${A.drive}` : `📞 ${A.call}`}{o.tg ? <span className="tg-badge" title="Telegram">✈️ Telegram</span> : null}</div>
                  <div><b>{o.name}</b> · <a href={`tel:${String(o.phone).replace(/[^\d+]/g, '')}`}>{o.phone}</a></div>
                  {o.type === 'order' ? (
                    <>
                      <div>{o.carName} · <b>{usd(o.total)}</b>{o.cost ? ` (+${usd(o.cost)})` : ''}</div>
                      <div className="muted small">📍 {o.address} {o.entrance && `· ${o.entrance}`} · {o.km} km</div>
                      <div className="muted small">🕒 {o.date ? fmtDate(o.date, lang) : ''} {o.slot}{o.comment ? ` · 💬 ${o.comment}` : ''}</div>
                    </>
                  ) : o.car ? <div>{o.car}{o.date ? ` · ${String(o.date).replace('T', ' ')}` : ''}</div> : null}
                  <div className="muted small">{new Date(o.at).toLocaleString(lang === 'en' ? 'en-GB' : 'ru-RU')}{o.status ? ` · ${S[o.status]}` : ''}</div>
                  {o.type === 'order' && <OrderStatus o={o} S={S} adminCall={adminCall} onSaved={(n) => setOrders((l) => l.map((x) => (x.id === n.id ? { ...x, ...n } : x)))} />}
                  {o.type !== 'order' && (
                    <div className="seg admin-lead">
                      {['new', 'done'].map((st) => <button key={st} className={(o.status || 'new') === st ? 'on' : ''} onClick={() => adminCall({ action: 'status', id: o.id, status: st }).then((j) => setOrders((l) => l.map((x) => (x.id === o.id ? { ...x, ...j.order } : x)))).catch(() => {})}>{st === 'done' ? '✓ ' + S.done : S.new}</button>)}
                    </div>
                  )}
                </article>
              ))}
            </div>
            <SaleList lang={lang} />
            {adminInfo?.role === 'owner' && <OwnerTools lang={lang} adminCall={adminCall} />}
          </>
        )}
    </section>
  )
}
