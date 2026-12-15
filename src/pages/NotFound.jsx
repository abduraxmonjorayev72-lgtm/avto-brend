import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'

const T = {
  uz: { h: 'Sahifa topilmadi', p: 'Bunday manzil yo‘q yoki o‘chirilgan.', home: 'Bosh sahifa', cat: 'Katalog' },
  ru: { h: 'Страница не найдена', p: 'Такого адреса нет или он был удалён.', home: 'На главную', cat: 'Каталог' },
  en: { h: 'Page not found', p: 'This address does not exist or was removed.', home: 'Home', cat: 'Catalog' },
}

export default function NotFound() {
  const { lang } = useI18n()
  const L = T[lang] || T.uz
  return (
    <section className="sec page-top nf">
      <div className="nf-code">404</div>
      <h1 className="h1">{L.h}</h1>
      <p className="lead">{L.p}</p>
      <div className="hero-cta">
        <Link className="btn btn-primary btn-lg" to="/">{L.home}</Link>
        <Link className="btn btn-ghost btn-lg" to="/catalog">{L.cat} →</Link>
      </div>
    </section>
  )
}
