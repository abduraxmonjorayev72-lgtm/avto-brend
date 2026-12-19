import { Link, useNavigate, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { LeadModal } from '../components/Fab'
import { EXTRA } from '../extra'
import { useI18n } from '../i18n'
import { useStore, usd, uzs, photos, cityOf } from '../store'
import Calculator from '../components/Calculator'
import CarCard from '../components/CarCard'
import { saleT } from '../sale'
import { PHOTO_CREDITS } from '../data/photoCredits'

export default function CarPage() {
  const { id } = useParams()
  const { t, lang } = useI18n()
  const { cars, allCars, favs, toggleFav, toggleCmp, cmp, notify, canEdit } = useStore()
  const nav = useNavigate()
  const [modal, setModal] = useState(null)
  const [shot, setShot] = useState(0)
  useEffect(() => setShot(0), [id])
  const X = EXTRA[lang]
  const car = allCars.find((c) => c.id === id)
  const S = saleT(lang)
  if (!car) return <section className="sec page-top"><p className="empty">{t.filters.nothing}</p><Link to="/catalog">{t.car.back}</Link></section>

  const specs = [
    [t.car.year, car.year], [t.car.mileage, `${(+car.mileage || 0).toLocaleString('ru-RU')} ${t.car.km}`],
    [t.car.engine, `${car.engine} · ${car.hp} ${t.car.hp}`], [t.car.fuel, t.car[car.fuel]],
    [t.car.gear, t.car[car.gear]], [t.car.body, t.car[car.body]], [t.car.color, t.car[car.color] || car.color],
    [{ uz: 'Shahar', ru: 'Город', en: 'City' }[lang], cityOf(car, lang)],
  ]
  const pics = photos(car)
  const cur = pics[Math.min(shot, pics.length - 1)] || car.img
  const credit = cur === `cars/${car.id}.jpg` && PHOTO_CREDITS[car.id]
  const others = cars.filter((c) => c.id !== car.id && c.body === car.body).slice(0, 3)

  return (
    <>
      <section className="sec page-top">
        <Link to="/catalog" className="back">{t.car.back}</Link>
        <div className="detail">
          <div className="detail-media">
            <div className="detail-img">
              <img src={cur} alt={`${car.brand} ${car.model}`} />
              {car.sale !== 'sale' ? <span className="tag tag-busy">{S[car.sale]}</span> : car.stock && <span className="tag">{t.car.stock}</span>}
              {pics.length > 1 && (
                <>
                  <button className="dg-nav prev" onClick={() => setShot((shot - 1 + pics.length) % pics.length)} aria-label="←">‹</button>
                  <button className="dg-nav next" onClick={() => setShot((shot + 1) % pics.length)} aria-label="→">›</button>
                  <span className="dg-count">{Math.min(shot, pics.length - 1) + 1} / {pics.length}</span>
                </>
              )}
            </div>
            {credit && (
              <p className="photo-credit">
                {{ uz: 'Namunaviy foto', ru: 'Фото для примера', en: 'Sample photo' }[lang]}: {credit.by} · <a href={credit.url} target="_blank" rel="noopener noreferrer">{credit.lic}, Wikimedia Commons</a>
              </p>
            )}
            {pics.length > 1 && (
              <div className="dg-thumbs">
                {pics.map((src, i) => (
                  <button key={src + i} className={i === shot ? 'on' : ''} onClick={() => setShot(i)} aria-label={`${i + 1}`}><img src={src} alt="" loading="lazy" /></button>
                ))}
              </div>
            )}
          </div>
          <div className="detail-info">
            <div className="card-brand">{car.brand}</div>
            <h1 className="h1">{car.model}</h1>
            <p className="lead-s">{car.desc?.[lang] || car.desc?.ru}</p>
            <div className="detail-price"><strong>{usd(car.price)}</strong><span className="muted">{uzs(car.price)}</span></div>
            <dl className="specs">{specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            {car.sale === 'sale'
              ? <button className="btn btn-primary btn-lg btn-block" onClick={() => nav(`/delivery/${car.id}`)}>🚚 {t.car.buy}</button>
              : <p className="sale-note">🔒 {car.sale === 'sold' ? S.soldBuy : S.reservedBuy}</p>}
            <div className="card-actions">
              <button className={'mini' + (favs.includes(car.id) ? ' on' : '')} onClick={() => { const was = favs.includes(car.id); toggleFav(car.id); notify(was ? t.toast.favDel : t.toast.favAdd) }}>♥ {t.nav.fav}</button>
              <button className={'mini' + (cmp.includes(car.id) ? ' on' : '')} onClick={() => { if (!toggleCmp(car.id)) notify(t.toast.cmpFull) }}>⇄ {t.car.compare}</button>
              {canEdit && <button className="mini" onClick={() => nav(`/edit/${car.id}`)}>✎ {t.car.edit}</button>}
              <button className="mini" onClick={() => setModal('drive')}>🏁 {X.testDrive}</button>
              <button className="mini" onClick={() => { navigator.clipboard?.writeText(location.href).then(() => notify(X.copied), () => notify(location.href)) }}>🔗 {X.share}</button>
            </div>
          </div>
        </div>
        {modal && <LeadModal car={car} mode={modal} onClose={() => setModal(null)} />}
      </section>
      <section className="sec">
        <h2 className="h2">{t.sec.calc}</h2>
        <Calculator price={car.price} />
      </section>
      {others.length > 0 && (
        <section className="sec">
          <h2 className="h2 related-h">{X.similar}</h2>
          <div className="grid">{others.map((c, i) => <CarCard key={c.id} car={c} index={i} />)}</div>
        </section>
      )}
    </>
  )
}
