import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MapContainer, Marker, Polyline, useMap } from 'react-leaflet'
import { useI18n, fmtDate } from '../i18n'
import { useStore, usd } from '../store'
import { SHOWROOM } from '../data/cars'
import { pinIcon, shopIcon, truckIcon, carDoneIcon } from '../components/mapIcons'
import MapTiles from '../components/MapTiles'
import { api } from '../api'
import { SITE, telHref } from '../../shared/siteConfig.js'

// Реальные статусы заказа: их меняет администратор в админ-панели (#/admin).
// Покупатель видит статус по секретному token своего заказа; страница обновляется сама каждые 30 сек.
const STEPS = ['new', 'confirmed', 'loading', 'onway', 'done']
const T = {
  uz: {
    s: { new: 'Buyurtma qabul qilindi', confirmed: 'Operator tasdiqladi', loading: 'Evakuatorga yuklanmoqda', onway: 'Yo‘lda', done: 'Yetkazildi', cancelled: 'Bekor qilindi' },
    hint: { new: 'Operator tez orada qo‘ng‘iroq qilib, vaqt va manzilni tasdiqlaydi.', confirmed: 'Buyurtma tasdiqlandi. Mashina tayyorlanmoqda.', loading: 'Mashina evakuatorga yuklanmoqda.', onway: 'Evakuator yo‘lda. Haydovchi yetib kelishdan oldin qo‘ng‘iroq qiladi.', done: 'Mashina belgilangan joyda. Xaridingiz muborak! 🎉', cancelled: 'Buyurtma bekor qilindi. Savollar bo‘lsa — qo‘ng‘iroq qiling.' },
    when: 'Kelishilgan vaqt', updated: 'Holat avtomatik yangilanadi', offline: 'Holat server ulanganda ko‘rinadi. Hozircha operator qo‘ng‘irog‘ini kuting.',
    notFound: 'Buyurtma topilmadi', notFoundP: 'Bunday raqamli buyurtma shu brauzerda yo‘q. Buyurtmani boshqa telefon yoki brauzerdan bergan bo‘lsangiz, bizga qo‘ng‘iroq qiling.',
    call: 'Qo‘ng‘iroq qilish', tgBtn: 'Holatni Telegram’da olish', tgOn: 'Telegram ulangan — holat o‘zgarsa, xabar keladi', tgHint: 'Bot ochiladi, «Start» ni bosing.', driver: 'Haydovchi', store: 'Do‘kon', track: 'Buyurtma',
  },
  ru: {
    s: { new: 'Заказ принят', confirmed: 'Оператор подтвердил', loading: 'Погрузка на эвакуатор', onway: 'В пути', done: 'Доставлено', cancelled: 'Отменён' },
    hint: { new: 'Оператор скоро позвонит, чтобы подтвердить время и адрес.', confirmed: 'Заказ подтверждён. Готовим машину.', loading: 'Машину грузят на эвакуатор.', onway: 'Эвакуатор в пути. Водитель позвонит перед приездом.', done: 'Машина на месте. Поздравляем с покупкой! 🎉', cancelled: 'Заказ отменён. Если есть вопросы — позвоните нам.' },
    when: 'Согласованное время', updated: 'Статус обновляется автоматически', offline: 'Статус появится, когда подключён сервер. Пока ожидайте звонка оператора.',
    notFound: 'Заказ не найден', notFoundP: 'Заказа с таким номером нет в этом браузере. Если вы оформляли его с другого телефона или браузера — позвоните нам.',
    call: 'Позвонить', tgBtn: 'Получать статус в Telegram', tgOn: 'Telegram подключён — пришлём сообщение при каждом изменении', tgHint: 'Откроется бот — нажмите «Start».', driver: 'Водитель', store: 'Магазин', track: 'Заказ',
  },
  en: {
    s: { new: 'Order received', confirmed: 'Confirmed by operator', loading: 'Loading on tow truck', onway: 'On the way', done: 'Delivered', cancelled: 'Cancelled' },
    hint: { new: 'An operator will call you soon to confirm the time and address.', confirmed: 'Order confirmed. We are preparing the car.', loading: 'The car is being loaded on the tow truck.', onway: 'The tow truck is on the way. The driver will call before arrival.', done: 'The car is at your door. Congratulations! 🎉', cancelled: 'The order was cancelled. Questions? Give us a call.' },
    when: 'Agreed time', updated: 'Status updates automatically', offline: 'Status will appear once the server is connected. Please wait for the operator’s call.',
    notFound: 'Order not found', notFoundP: 'There is no order with this number in this browser. If you ordered from another phone or browser, please call us.',
    call: 'Call', tgBtn: 'Get status in Telegram', tgOn: 'Telegram connected — you’ll get a message on every update', tgHint: 'The bot will open — tap “Start”.', driver: 'Driver', store: 'Store', track: 'Order',
  },
}

function buildRoute(a, b, n = 80) {
  const mid = { lat: (a.lat + b.lat) / 2 + (b.lng - a.lng) * 0.18, lng: (a.lng + b.lng) / 2 - (b.lat - a.lat) * 0.18 }
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t
    return [u * u * a.lat + 2 * u * t * mid.lat + t * t * b.lat, u * u * a.lng + 2 * u * t * mid.lng + t * t * b.lng]
  })
}

function Fit({ route }) {
  const map = useMap()
  useEffect(() => { if (route.length) map.fitBounds(route, { padding: [50, 50] }) }, [route])
  return null
}

export default function Track() {
  const { orderId } = useParams()
  const { t, lang } = useI18n()
  const L = T[lang] || T.uz
  const { orders } = useStore()
  const order = orders.find((o) => o.id === orderId)
  const [info, setInfo] = useState(null)       // статус с сервера
  const [online, setOnline] = useState(null)   // null — ещё не знаем, false — сервера нет

  useEffect(() => {
    setInfo(null); setOnline(null)
    if (!order?.token) { setOnline(false); return }
    let alive = true, timer
    const load = () => api(`order?id=${encodeURIComponent(order.id)}&token=${order.token}`)
      .then((j) => { if (!alive) return; setInfo(j); setOnline(true); if (!['done', 'cancelled'].includes(j.status)) timer = setTimeout(load, 30000) })
      .catch((e) => { if (!alive) return; setOnline(e.status === 404 && e.code === 'not_found' ? true : false); if (e.status === 429 || e.status >= 500) timer = setTimeout(load, 60000) })
    load()
    return () => { alive = false; clearTimeout(timer) }
  }, [order?.id])

  const route = useMemo(() => order ? buildRoute(SHOWROOM, order.point) : [], [order])

  if (!order) return (
    <section className="sec page-top">
      <h1 className="h1">{L.notFound}</h1>
      <p className="lead">{L.notFoundP}</p>
      <div className="hero-cta">
        <a className="btn btn-primary" href={telHref()}>📞 {SITE.phone}</a>
        <Link className="btn btn-ghost" to="/delivery">{t.nav.delivery} →</Link>
      </div>
      {orders.length > 0 && <MyOrders orders={orders} t={t} />}
    </section>
  )

  const status = info?.status || 'new'
  const cancelled = status === 'cancelled'
  const done = status === 'done'
  const stage = Math.max(0, STEPS.indexOf(status))
  const when = (info?.history || []).reduce((m, h) => ({ ...m, [h.s]: h.at }), {})

  return (
    <section className="sec page-top">
      <div className="track-head">
        <div>
          <div className="kicker">{L.track} {order.id}</div>
          <h1 className="h1">{L.s[status]}</h1>
        </div>
        <div className="eta">{done ? '✓' : cancelled ? '✕' : <>{L.when}<b className="eta-slot">{order.slot}</b>{fmtDate(order.date, lang)}</>}</div>
      </div>

      <div className="progress"><div style={{ width: `${cancelled ? 0 : (stage / (STEPS.length - 1)) * 100}%` }} /></div>

      <div className="track-grid">
        <div className="map-box map-tall">
          <MapContainer center={[order.point.lat, order.point.lng]} zoom={13} style={{ height: '100%', width: '100%' }}>
            <MapTiles short />
            <Fit route={route} />
            <Polyline positions={route} pathOptions={{ color: '#E10600', weight: 6, opacity: status === 'onway' ? 0.9 : 0.25, dashArray: status === 'onway' ? '12 10' : null }} />
            <Marker position={[SHOWROOM.lat, SHOWROOM.lng]} icon={['loading'].includes(status) ? truckIcon : shopIcon} />
            <Marker position={[order.point.lat, order.point.lng]} icon={done ? carDoneIcon : pinIcon} />
          </MapContainer>
        </div>

        <aside className="track-side">
          <p className="done-msg">{L.hint[status]}</p>
          {info?.note && <p className="muted">💬 {info.note}</p>}
          {!cancelled && (
            <ol className="timeline">
              {STEPS.map((s, i) => (
                <li key={s} className={done || i < stage ? 'ok' : i === stage ? 'now' : ''}>
                  <i>{done || i < stage ? '✓' : i + 1}</i>
                  <span>{L.s[s]}{when[s] ? <small className="muted"> · {new Date(when[s]).toLocaleTimeString(lang === 'en' ? 'en-GB' : 'ru-RU', { hour: '2-digit', minute: '2-digit' })}</small> : null}</span>
                </li>
              ))}
            </ol>
          )}
          <p className="muted small">{online === false ? L.offline : online ? '↻ ' + L.updated : ''}</p>
          {/* Уведомления в Telegram: ссылка открывает бота, бот запоминает чат для этого заказа */}
          {info?.tg ? <p className="tg-on">✓ {L.tgOn}</p>
            : info?.bot && !['done', 'cancelled'].includes(status) && (
              <a className="btn btn-tg btn-block" href={`https://t.me/${info.bot}?start=o_${order.id}_${order.token}`} target="_blank" rel="noopener noreferrer"
                onClick={() => { let n = 0; const tick = () => api(`order?id=${encodeURIComponent(order.id)}&token=${order.token}`).then((j) => { setInfo(j); if (!j.tg && ++n < 20) setTimeout(tick, 6000) }).catch(() => {}); setTimeout(tick, 6000) }}>
                ✈️ {L.tgBtn}<small>{L.tgHint}</small>
              </a>
            )}
          <div className="order-card">
            <img src={order.carImg} alt="" />
            <div>
              <b>{order.carName}</b>
              <span className="muted small">📍 {order.address}{order.entrance && ` · ${order.entrance}`}</span>
              <span className="muted small">🕑 {fmtDate(order.date, lang)} · {order.slot}</span>
              <span>{usd(order.total)}</span>
            </div>
          </div>
          <div className="driver">
            <div className="avatar">{info?.driver ? info.driver.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() : 'AB'}</div>
            <div><span className="muted small">{info?.driver ? L.driver : L.store}</span><b>{info?.driver || SITE.phone}</b></div>
            <a className="btn btn-dark" href={telHref(info?.driverPhone || SITE.phone)}>📞 {L.call}</a>
          </div>
        </aside>
      </div>

      <MyOrders orders={orders} current={order.id} t={t} />
    </section>
  )
}

function MyOrders({ orders, current, t }) {
  return (
    <>
      <h2 className="h2 mt">{t.track.myOrders}</h2>
      <div className="orders">
        {orders.map((o) => (
          <Link key={o.id} to={`/track/${o.id}`} className={'order-row' + (o.id === current ? ' on' : '')}>
            <img src={o.carImg} alt="" /><b>{o.id}</b><span>{o.carName}</span><span className="muted">{o.slot}</span><span>{usd(o.total)}</span><em>{t.track.open} →</em>
          </Link>
        ))}
      </div>
    </>
  )
}
