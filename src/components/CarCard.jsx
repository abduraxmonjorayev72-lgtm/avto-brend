import { Link, useNavigate } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useStore, usd, monthly, photos } from '../store'
import './CarCard.css'
import { saleT } from '../sale'
import { haptic } from '../telegram'

export default function CarCard({ car, index = 0 }) {
  const { t, lang } = useI18n()
  const { favs, toggleFav, cmp, toggleCmp, deleteCar, notify, canEdit, isOwner } = useStore()
  const nav = useNavigate()
  const fav = favs.includes(car.id)
  const inCmp = cmp.includes(car.id)
  const pm = monthly(car.price, car.price * 0.3, 36, 24)
  const count = photos(car).length
  const S = saleT(lang)
  const busy = car.sale === 'reserved' || car.sale === 'sold'

  return (
    <article className="card" style={{ animationDelay: `${Math.min(index, 8) * 0.06}s` }}>
      <Link to={`/car/${car.id}`} className="card-img">
        <img src={car.img} alt={`${car.brand} ${car.model}`} loading="lazy" />
        {busy ? <span className="tag tag-busy">{S[car.sale]}</span> : car.stock && <span className="tag">{t.car.stock}</span>}
        {count > 1 && <span className="card-photos">📷 {count}</span>}
        <span className="card-year">{car.year}</span>
      </Link>
      <button className={'heart' + (fav ? ' on' : '')} onClick={() => { toggleFav(car.id); haptic('light'); notify(fav ? t.toast.favDel : t.toast.favAdd) }} aria-label="fav">♥</button>
      <div className="card-body">
        <div className="card-brand">{car.brand}</div>
        <h3 className="card-title"><Link to={`/car/${car.id}`}>{car.model}</Link></h3>
        <div className="chips">
          <span>{(+car.mileage || 0).toLocaleString('ru-RU')} {t.car.km}</span>
          <span>{car.engine} · {car.hp} {t.car.hp}</span>
          <span>{t.car[car.gear]}</span>
        </div>
        <p className="card-desc">{car.desc?.[lang] || car.desc?.ru}</p>
        <div className="card-price">
          <strong>{usd(car.price)}</strong>
          <span>{t.car.perMonth} {usd(pm)}</span>
        </div>
        {busy
          ? <button className="btn btn-ghost btn-block" disabled>🔒 {S[car.sale]}</button>
          : <button className="btn btn-primary btn-block" onClick={() => nav(`/delivery/${car.id}`)}>🚚 {t.car.buy}</button>}
        <div className="card-actions">
          <button className={'mini' + (inCmp ? ' on' : '')} onClick={() => { if (!toggleCmp(car.id)) notify(t.toast.cmpFull) }}>⇄ {inCmp ? t.car.inCompare : t.car.compare}</button>
          {canEdit && <button className="mini" onClick={() => nav(`/edit/${car.id}`)}>✎ {t.car.edit}</button>}
          {canEdit && isOwner && <button className="mini danger" onClick={() => { if (confirm(t.car.confirmDel)) deleteCar(car.id).catch((e) => notify('⚠️ ' + (e.code || e.message))) }}>✕</button>}
        </div>
      </div>
    </article>
  )
}
