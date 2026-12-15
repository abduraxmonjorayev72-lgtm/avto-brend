import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useStore } from '../store'
import { EXTRA } from '../extra'
import CarCard from './CarCard'

export default function CatalogGrid({ initialQuery = '' }) {
  const { t, lang } = useI18n()
  const X = EXTRA[lang]
  const { cars } = useStore()
  const [sp, setSp] = useSearchParams()
  const [q, setQ] = useState(initialQuery)
  const [body, setBody] = useState('all')
  const [sort, setSort] = useState('cheap')
  const [max, setMax] = useState(0)
  const [fuel, setFuel] = useState('all')
  const brand = sp.get('brand') || 'all'
  const setBrand = (b) => { const n = new URLSearchParams(sp); b === 'all' ? n.delete('brand') : n.set('brand', b); setSp(n, { replace: true }) }

  const brands = useMemo(() => [...new Set(cars.map((c) => c.brand))].sort(), [cars])
  const top = Math.max(...cars.map((c) => c.price), 10000)
  const limit = max || top

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    let r = cars.filter((c) =>
      (!s || `${c.brand} ${c.model}`.toLowerCase().includes(s)) &&
      (body === 'all' || c.body === body) &&
      (brand === 'all' || c.brand === brand) &&
      (fuel === 'all' || c.fuel === fuel) &&
      c.price <= limit)
    r = [...r].sort((a, b) => sort === 'cheap' ? a.price - b.price : sort === 'exp' ? b.price - a.price : b.year - a.year)
    return r
  }, [cars, q, body, sort, limit, brand, fuel])

  const reset = () => { setQ(''); setBody('all'); setSort('cheap'); setMax(0); setFuel('all'); setBrand('all') }

  return (
    <>
      <div className="filters">
        <input className="input search" aria-label={t.hero.search} placeholder={'🔍  ' + t.hero.search} value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="seg">
          {['all', 'sedan', 'hatchback', 'suv', 'coupe'].map((b) => (
            <button key={b} className={body === b ? 'on' : ''} onClick={() => setBody(b)}>{t.filters[b]}</button>
          ))}
        </div>
        <select className="input select" aria-label={X.allBrands} value={brand} onChange={(e) => setBrand(e.target.value)}>
          <option value="all">{X.allBrands}</option>
          {brands.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <select className="input select" aria-label={X.allFuels} value={fuel} onChange={(e) => setFuel(e.target.value)}>
          <option value="all">{X.allFuels}</option>
          {['petrol', 'diesel', 'gas', 'electric'].map((f) => <option key={f} value={f}>{t.car[f]}</option>)}
        </select>
        <label className="range-f">
          ≤ ${limit.toLocaleString('en-US')}
          <input type="range" aria-label={`≤ $${limit}`} min="3000" max={top} step="500" value={limit} onChange={(e) => setMax(+e.target.value)} />
        </label>
        <select className="input select" aria-label={t.filters.cheap + ' / ' + t.filters.exp} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="cheap">{t.filters.cheap}</option>
          <option value="exp">{t.filters.exp}</option>
          <option value="new">{t.filters.new}</option>
        </select>
        <button className="btn btn-ghost" onClick={reset}>↺ {X.reset}</button>
      </div>
      <p className="muted found">{X.found}: <b>{list.length}</b></p>
      {list.length === 0 ? <p className="empty">{t.filters.nothing}</p> : (
        <div className="grid">{list.map((c, i) => <CarCard key={c.id} car={c} index={i} />)}</div>
      )}
    </>
  )
}
