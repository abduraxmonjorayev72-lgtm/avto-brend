import { Link, useNavigate } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useStore, usd } from '../store'

export default function Compare() {
  const { t } = useI18n()
  const { allCars: cars, cmp, setCmp, toggleCmp } = useStore()
  const nav = useNavigate()
  const list = cmp.map((id) => cars.find((c) => c.id === id)).filter(Boolean)

  // Подсветка лучшего значения в строке: min/max
  const rows = [
    { k: t.calc.price, f: (c) => usd(c.price), v: (c) => c.price, best: 'min' },
    { k: t.car.year, f: (c) => c.year, v: (c) => c.year, best: 'max' },
    { k: t.car.mileage, f: (c) => `${(+c.mileage || 0).toLocaleString('ru-RU')} ${t.car.km}`, v: (c) => c.mileage, best: 'min' },
    { k: t.car.engine, f: (c) => c.engine },
    { k: t.car.hp, f: (c) => c.hp, v: (c) => c.hp, best: 'max' },
    { k: t.car.fuel, f: (c) => t.car[c.fuel] },
    { k: t.car.gear, f: (c) => t.car[c.gear] },
    { k: t.car.body, f: (c) => t.car[c.body] },
  ]

  return (
    <section className="sec page-top">
      <div className="track-head">
        <h1 className="h1">⇄ {t.cmp.title}</h1>
        {list.length > 0 && <button className="btn btn-ghost" onClick={() => setCmp([])}>{t.cmp.clear}</button>}
      </div>
      {list.length === 0 ? <p className="empty">{t.cmp.empty} · <Link to="/catalog">{t.nav.catalog} →</Link></p> : (
        <div className="cmp-wrap">
          <table className="cmp" style={{ '--n': list.length }}>
            <thead>
              <tr><th></th>{list.map((c) => (
                <th key={c.id}>
                  <img src={c.img} alt="" />
                  <div className="cmp-name" lang="en">{c.model}<button onClick={() => toggleCmp(c.id)}>✕</button></div>
                </th>))}</tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const vals = r.v ? list.map(r.v) : []
                const bestVal = r.v && list.length > 1 ? (r.best === 'min' ? Math.min(...vals) : Math.max(...vals)) : null
                return (
                  <tr key={r.k}><td>{r.k}</td>{list.map((c) => (
                    <td key={c.id} className={r.v && r.v(c) === bestVal ? 'best' : ''}>{r.f(c)}{r.v && r.v(c) === bestVal && <small>{t.cmp.best}</small>}</td>
                  ))}</tr>
                )
              })}
              <tr><td></td>{list.map((c) => <td key={c.id}><button className="btn btn-primary btn-block" onClick={() => nav(`/delivery/${c.id}`)}>🚚 {t.car.buy}</button></td>)}</tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
