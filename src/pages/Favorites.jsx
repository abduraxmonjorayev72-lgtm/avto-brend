import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useStore } from '../store'
import CarCard from '../components/CarCard'

export default function Favorites() {
  const { t } = useI18n()
  const { allCars: cars, favs } = useStore()
  const list = cars.filter((c) => favs.includes(c.id))
  return (
    <section className="sec page-top">
      <h1 className="h1">♥ {t.fav.title}</h1>
      {list.length === 0 ? <p className="empty">{t.fav.empty} · <Link to="/catalog">{t.nav.catalog} →</Link></p> :
        <div className="grid">{list.map((c, i) => <CarCard key={c.id} car={c} index={i} />)}</div>}
    </section>
  )
}
