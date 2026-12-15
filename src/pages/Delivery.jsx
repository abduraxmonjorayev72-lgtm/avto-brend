import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { MapContainer, Marker, Polyline, useMapEvents, useMap } from 'react-leaflet'
import { useI18n, fmtDate } from '../i18n'
import { useStore, usd, uzs, distanceKm, deliveryCost } from '../store'
import { sendLead, reverseGeocode, searchAddress } from '../api'
import { SHOWROOM } from '../data/cars'
import { pinIcon, shopIcon } from '../components/mapIcons'
import MapTiles from '../components/MapTiles'
import Consent from '../components/Consent'
import { goal } from '../analytics'
import { saleT } from '../sale'
import { tgName, canRequestPhone, requestPhone, haptic } from '../telegram'

const SLOTS = ['09:00–11:00', '11:00–13:00', '13:00–15:00', '15:00–17:00', '17:00–19:00', '19:00–21:00']

// Клик по карте ставит метку
function ClickToPin({ onPick }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) })
  return null
}
// Перелёт камеры к точке
function FlyTo({ point }) {
  const map = useMap()
  useEffect(() => { if (point) map.flyTo([point.lat, point.lng], Math.max(map.getZoom(), 16), { duration: 0.8 }) }, [point?.fly])
  return null
}

export default function Delivery() {
  const { id } = useParams()
  const { t, lang } = useI18n()
  const { cars, allCars, addOrder, notify, setSaleStatus } = useStore()
  const nav = useNavigate()
  const [carId, setCarId] = useState(id || cars[0]?.id)
  const car = allCars.find((c) => c.id === carId) || cars.find((c) => c.sale === 'sale') || cars[0]

  const [point, setPoint] = useState(null)
  const [address, setAddress] = useState('')
  const [geoBusy, setGeoBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [entrance, setEntrance] = useState('')
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 1); return d }), [])
  const [day, setDay] = useState(0)
  const [slot, setSlot] = useState(SLOTS[1])
  const [name, setName] = useState(tgName) // в Telegram — имя из профиля
  const [phone, setPhone] = useState('+998 ')
  const [comment, setComment] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => { if (id) setCarId(id) }, [id])

  // Обратное геокодирование: координаты → адрес (OpenStreetMap Nominatim)
  const reqId = useRef(0)
  const pick = async (p, fly = false) => {
    const my = ++reqId.current
    setPoint({ ...p, fly: fly ? Date.now() : point?.fly })
    setErr('')
    setGeoBusy(true)
    try {
      const a = await reverseGeocode(p.lat, p.lng, lang)
      if (my !== reqId.current) return
      setAddress(a || `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`)
    } catch {
      setAddress(`${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`)
    } finally { if (my === reqId.current) setGeoBusy(false) }
  }

  const search = async (e) => {
    e.preventDefault()
    if (!query.trim()) return
    try {
      const found = await searchAddress(query.trim(), lang)
      if (found) pick(found, true)
      else setErr(t.filters.nothing)
    } catch { setErr(t.filters.nothing) }
  }

  const myLocation = () => {
    if (!navigator.geolocation) return setErr(t.del.needPoint)
    setGeoBusy(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => pick({ lat: pos.coords.latitude, lng: pos.coords.longitude }, true),
      () => { setGeoBusy(false); setErr(t.del.needPoint) },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const km = point ? distanceKm(SHOWROOM, point) * 1.3 : 0
  const cost = point ? deliveryCost(distanceKm(SHOWROOM, point)) : 0
  const total = (car?.price || 0) + cost

  const [sending, setSending] = useState(false)
  const S = saleT(lang)
  const carBusy = car && car.sale !== 'sale'
  const submit = async () => {
    if (sending) return
    if (carBusy) return setErr(car.sale === 'sold' ? S.soldBuy : S.reservedBuy)
    if (!car) return
    if (!point) return setErr(t.del.needPoint)
    if (name.trim().length < 2 || phone.replace(/\D/g, '').length < 12) return setErr(t.del.needContacts)
    const order = {
      // время + случайная часть: номера не повторяются даже при тысячах заказов
      id: 'AB-' + Date.now().toString(36).slice(-5).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, '0'),
      carId: car.id, carName: `${car.brand} ${car.model}`, carImg: car.img,
      point: { lat: point.lat, lng: point.lng }, address, entrance,
      date: days[day].toISOString(), slot, name, phone, comment,
      km: Math.round(km * 10) / 10, cost, total, createdAt: Date.now(),
      // секрет для отслеживания статуса (знает только покупатель)
      token: Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 20),
    }
    setSending(true)
    // Сначала бронируем на сервере: если машину уже взял другой покупатель — сообщаем и не оформляем
    const r = await sendLead('order', { ...order, lang }) // → Telegram администратору + база
    setSending(false)
    if (r.code === 'car_taken') { haptic('error'); setErr(saleT(lang).taken); setSaleStatus((m) => ({ ...(m || {}), [car.id]: 'reserved' })); return }
    addOrder(order)
    haptic('success')
    goal('order')
    notify(t.toast.ordered)
    nav(`/track/${order.id}`)
  }

  const fmtDay = (d) => fmtDate(d, lang)

  return (
    <section className="sec page-top">
      <h1 className="h1">📍 {t.del.title}</h1>

      {/* Выбор машины */}
      <div className="car-strip">
        {cars.map((c) => (
          <button key={c.id} className={'strip-i' + (c.id === car?.id ? ' on' : '') + (c.sale !== 'sale' ? ' busy' : '')} onClick={() => setCarId(c.id)} title={c.sale !== 'sale' ? S[c.sale] : undefined}>
            <img src={c.img} alt="" /><span>{c.model}</span><b>{c.sale !== 'sale' ? '🔒 ' + S[c.sale] : usd(c.price)}</b>
          </button>
        ))}
      </div>

      <div className="del-grid">
        <div className="del-main">
          {/* Шаг 1: карта */}
          <div className="panel">
            <h3 className="panel-h"><i>1</i>{t.del.step1}</h3>
            <p className="muted small">{t.del.step1hint}</p>
            <div className="map-tools">
              <form onSubmit={search} className="map-search">
                <input className="input" placeholder={t.del.searchAddr} value={query} onChange={(e) => setQuery(e.target.value)} />
                <button className="btn btn-dark">{t.del.find}</button>
              </form>
              <button className="btn btn-ghost" onClick={myLocation}>◎ {t.del.myLoc}</button>
            </div>
            <div className="map-box">
              <MapContainer center={[SHOWROOM.lat, SHOWROOM.lng]} zoom={12} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
                <MapTiles />
                <ClickToPin onPick={(p) => pick(p)} />
                <FlyTo point={point} />
                <Marker position={[SHOWROOM.lat, SHOWROOM.lng]} icon={shopIcon} />
                {point && (
                  <>
                    <Marker position={[point.lat, point.lng]} icon={pinIcon} draggable
                      eventHandlers={{ dragend: (e) => { const ll = e.target.getLatLng(); pick({ lat: ll.lat, lng: ll.lng }) } }} />
                    <Polyline positions={[[SHOWROOM.lat, SHOWROOM.lng], [point.lat, point.lng]]} pathOptions={{ color: '#E10600', weight: 3, dashArray: '8 8' }} />
                  </>
                )}
              </MapContainer>
            </div>
            <div className="row2">
              <label className="fld">{t.del.address}
                <input className="input" value={geoBusy ? t.del.loading : address} onChange={(e) => setAddress(e.target.value)} />
              </label>
              <label className="fld">{t.del.entrance}
                <input className="input" placeholder={t.del.entranceHint} value={entrance} onChange={(e) => setEntrance(e.target.value)} />
              </label>
            </div>
          </div>

          {/* Шаг 2: время */}
          <div className="panel">
            <h3 className="panel-h"><i>2</i>{t.del.step2}</h3>
            <div className="days">
              {days.map((d, i) => <button key={i} className={day === i ? 'on' : ''} onClick={() => setDay(i)}>{fmtDay(d)}</button>)}
            </div>
            <div className="slots">
              {SLOTS.map((s) => <button key={s} className={slot === s ? 'on' : ''} onClick={() => setSlot(s)}>{s}</button>)}
            </div>
          </div>

          {/* Шаг 3: контакты */}
          <div className="panel">
            <h3 className="panel-h"><i>3</i>{t.del.step3}</h3>
            <div className="row2">
              <label className="fld">{t.del.name}<input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
              <label className="fld">{t.del.phone}<input className="input" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
                {canRequestPhone() && <button type="button" className="tg-phone" onClick={async () => { const p = await requestPhone(); if (p) { setPhone(p); haptic('success') } }}>✈️ {{ uz: 'Raqamni Telegram’dan olish', ru: 'Взять номер из Telegram', en: 'Use my Telegram number' }[lang] || 'Telegram'}</button>}
              </label>
            </div>
            <label className="fld">{t.del.comment}<textarea className="input" rows="3" value={comment} onChange={(e) => setComment(e.target.value)} /></label>
          </div>
        </div>

        {/* Итог */}
        <aside className="summary">
          {car && <img src={car.img} alt="" />}
          <div className="summary-in">
            <div className="card-brand">{car?.brand}</div>
            <h3 className="h3">{car?.model}</h3>
            <div className="sum-line"><span>{t.del.carPrice}</span><b>{usd(car?.price || 0)}</b></div>
            <div className="sum-line"><span>{t.del.distance}</span><b>{point ? `${km.toFixed(1)} km` : '—'}</b></div>
            <div className="sum-line"><span>{t.del.cost}</span><b className={cost === 0 && point ? 'green' : ''}>{point ? (cost === 0 ? t.del.free : usd(cost)) : '—'}</b></div>
            <div className="sum-line"><span>{t.del.slot}</span><b>{fmtDay(days[day])}, {slot}</b></div>
            <div className="sum-total"><span>{t.del.total}</span><strong>{usd(total)}</strong><em>{uzs(total)}</em></div>
            <p className="small muted">{t.del.freeNote}</p>
            {err && <p className="err">{err}</p>}
            {carBusy && <p className="sale-note">🔒 {car.sale === 'sold' ? S.soldBuy : S.reservedBuy}</p>}
            <button className="btn btn-primary btn-lg btn-block" onClick={submit} disabled={sending || carBusy}>{sending ? '…' : t.del.order + ' →'}</button>
            <Consent />
          </div>
        </aside>
      </div>
    </section>
  )
}
