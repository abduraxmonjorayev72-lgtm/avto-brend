import { useI18n } from '../i18n'
import CatalogGrid from '../components/CatalogGrid'

export default function Catalog() {
  const { t } = useI18n()
  return (
    <section className="sec page-top">
      <h1 className="h1">{t.sec.catalog}</h1>
      <p className="muted lead-s">{t.sec.catalogSub}</p>
      <CatalogGrid />
    </section>
  )
}
