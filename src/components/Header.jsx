import { NavLink, Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { LANGS, useI18n } from '../i18n'
import { useStore } from '../store'
import { inTelegram, tgDark } from '../telegram'

export default function Header() {
  const { t, lang, setLang } = useI18n()
  const { favs, cmp, canEdit } = useStore()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const [dark, setDark] = useState(() => { try { const v = localStorage.getItem('autodrive.theme'); if (v) return v === 'dark' } catch {} return inTelegram ? tgDark() : false })
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try { localStorage.setItem('autodrive.theme', dark ? 'dark' : 'light') } catch {}
  }, [dark])
  return (
    <header className="hdr">
      <div className="hdr-in">
        <Link to="/" className="logo" onClick={close}>AVTO<b>BREND</b></Link>
        <nav className={'nav' + (open ? ' open' : '')}>
          <NavLink to="/" end onClick={close}>{t.nav.home}</NavLink>
          <NavLink to="/catalog" onClick={close}>{t.nav.catalog}</NavLink>
          <NavLink to="/delivery" onClick={close}>{t.nav.delivery}</NavLink>
          <NavLink to="/compare" onClick={close}>{t.nav.compare}{cmp.length > 0 && <i className="badge">{cmp.length}</i>}</NavLink>
          <NavLink to="/favorites" onClick={close}>♥ {t.nav.fav}{favs.length > 0 && <i className="badge">{favs.length}</i>}</NavLink>
          {canEdit && <NavLink to="/add" className="nav-add" onClick={close}>+ {t.nav.add}</NavLink>}
        </nav>
        <div className="lang-sw">
          {LANGS.map((l) => (
            <button key={l.code} className={lang === l.code ? 'on' : ''} onClick={() => setLang(l.code)}>{l.label}</button>
          ))}
        </div>
        <button className="theme-b" onClick={() => setDark(!dark)} aria-label="theme">{dark ? '☀️' : '🌙'}</button>
        <button className="burger" onClick={() => setOpen(!open)} aria-label="menu">{open ? '✕' : '☰'}</button>
      </div>
    </header>
  )
}
