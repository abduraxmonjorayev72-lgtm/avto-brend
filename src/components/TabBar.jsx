import { NavLink } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useStore } from '../store'
import { haptic } from '../telegram'

// Нижнее меню как в приложении — показывается только внутри Telegram
const I = {
  home: <path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  cat: <><path d="M5 16h14l-1.6-5.2A2 2 0 0 0 15.5 9.4h-7a2 2 0 0 0-1.9 1.4z" /><circle cx="8" cy="17.5" r="1.6" /><circle cx="16" cy="17.5" r="1.6" /><path d="M4 16v-1M20 16v-1" /></>,
  del: <><path d="M2 7h11v9H2zM13 10h4.5l3 3v3H13z" /><circle cx="6" cy="17.5" r="1.6" /><circle cx="17" cy="17.5" r="1.6" /></>,
  fav: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  cmp: <path d="M7 7h12l-3-3M17 17H5l3 3" />,
}

export default function TabBar() {
  const { t } = useI18n()
  const { favs, cmp } = useStore()
  const tabs = [
    ['/', 'home', t.nav.home, 0, true],
    ['/catalog', 'cat', t.nav.catalog, 0],
    ['/delivery', 'del', t.nav.delivery, 0],
    ['/favorites', 'fav', t.nav.fav, favs.length],
    ['/compare', 'cmp', t.nav.compare, cmp.length],
  ]
  return (
    <nav className="tabbar" aria-label="menu">
      {tabs.map(([to, ic, label, n, end]) => (
        <NavLink key={to} to={to} end={end} onClick={() => haptic('light')}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{I[ic]}</svg>
          <span>{label}</span>
          {n > 0 && <i>{n}</i>}
        </NavLink>
      ))}
    </nav>
  )
}
