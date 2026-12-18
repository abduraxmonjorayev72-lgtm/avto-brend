import { Link } from 'react-router-dom'
import { LANGS, useI18n } from '../i18n'
import { SITE, telHref } from '../../shared/siteConfig.js'

const PRIV = { uz: 'Maxfiylik siyosati', ru: 'Политика конфиденциальности', en: 'Privacy policy' }
// Вход в админ-панель для владельца и помощников (логин + пароль)
const STAFF = { uz: 'Yordamchilar', ru: 'Помощники', en: 'Staff' }

export default function Footer() {
  const { t, setLang, lang } = useI18n()
  return (
    <footer className="ftr">
      {/* SVG + textLength: надпись всегда ровно во всю ширину, с любым шрифтом и на любом экране */}
      <svg className="ftr-big" viewBox="0 0 1000 170" role="img" aria-label="AVTOBREND">
        <text x="4" y="146" textLength="985" lengthAdjust="spacingAndGlyphs">AVTO<tspan className="ftr-red">BREND</tspan></text>
      </svg>
      <div className="ftr-row">
        <div>
          <p>{t.footer.rights}</p>
          <p className="muted">{SITE.address[lang] || SITE.address.uz}</p>
          <p className="ftr-phones">{(SITE.phones || [SITE.phone]).map((p) => <a key={p} href={telHref(p)}>📞 {p}</a>)}</p>
          <p className="muted small">{SITE.hours[lang] || SITE.hours.uz}{SITE.email ? <> · <a href={`mailto:${SITE.email}`}>{SITE.email}</a></> : null}</p>
          {(SITE.telegram || SITE.instagram || SITE.bot) && (
            <p className="ftr-social">
              {SITE.telegram && <a href={SITE.telegram} target="_blank" rel="noopener noreferrer">Telegram</a>}
              {SITE.bot && <a href={SITE.bot} target="_blank" rel="noopener noreferrer">Telegram bot</a>}
              {SITE.instagram && <a href={SITE.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>}
            </p>
          )}
        </div>
        <div className="ftr-links">
          <Link to="/catalog">{t.nav.catalog}</Link>
          <Link to="/delivery">{t.nav.delivery}</Link>
          <Link to="/compare">{t.nav.compare}</Link>
          <Link to="/favorites">{t.nav.fav}</Link>
          <Link to="/privacy">{PRIV[lang] || PRIV.uz}</Link>
        </div>
        <div className="lang-sw lang-sw-ftr">
          {LANGS.map((l) => (
            <button key={l.code} className={lang === l.code ? 'on' : ''} onClick={() => setLang(l.code)}>{l.flag} {l.label}</button>
          ))}
        </div>
      </div>
      <p className="muted small">© {new Date().getFullYear()} {SITE.name} · <Link to="/admin" className="ftr-staff">{STAFF[lang] || STAFF.uz}</Link></p>
    </footer>
  )
}
