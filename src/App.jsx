import { Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, lazy, Suspense } from 'react'
import { useI18n } from './i18n'
import { useStore } from './store'
import LangGate from './components/LangGate'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import Catalog from './pages/Catalog'
import CarPage from './pages/CarPage'
import Favorites from './pages/Favorites'
import Fab from './components/Fab'
import AiChat from './components/AiChat'
import Admin, { AdminLogin, ADMIN_T } from './pages/Admin'
import NotFound from './pages/NotFound'
import { initAnalytics, trackPage } from './analytics'
import { inTelegram, setBackButton } from './telegram'
import TabBar from './components/TabBar'
import { track, trackVisit } from './track'

// Тяжёлые страницы загружаются отдельно, только когда их открывают
const Delivery = lazy(() => import('./pages/Delivery'))
const Track = lazy(() => import('./pages/Track'))
const Compare = lazy(() => import('./pages/Compare'))
const AddCar = lazy(() => import('./pages/AddCar'))
const Privacy = lazy(() => import('./pages/Privacy'))

export default function App() {
  const { lang, t } = useI18n()
  const { toast, canEdit, cars } = useStore()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  // Статистика для владельца в Telegram: вход на сайт и просмотр машин
  useEffect(() => { trackVisit() }, [])
  useEffect(() => { const m = /^\/car\/([^/]+)/.exec(pathname); if (m) track('car', decodeURIComponent(m[1])) }, [pathname])
  // В Telegram: кнопка «Назад» в шапке Telegram на всех страницах, кроме главной
  const navigate = useNavigate()
  useEffect(() => {
    if (!inTelegram) return
    setBackButton(pathname !== '/', () => (window.history.length > 1 ? navigate(-1) : navigate('/')))
  }, [pathname])

  // Название вкладки для каждой страницы (видно в браузере, закладках и поиске) + статистика
  useEffect(() => {
    if (!lang) return
    const TAG = { uz: 'avtomobillar uyingizgacha yetkazib beriladi', ru: 'автомобили с доставкой к дому', en: 'cars delivered to your door' }
    const part = pathname.split('/')[1] || ''
    const car = part === 'car' || part === 'delivery' ? cars.find((c) => c.id === pathname.split('/')[2]) : null
    const names = { catalog: t.nav.catalog, delivery: t.nav.delivery, compare: t.nav.compare, favorites: t.nav.fav, track: t.track.title, add: t.nav.add, edit: t.nav.add, admin: 'Admin', privacy: { uz: 'Maxfiylik siyosati', ru: 'Политика конфиденциальности', en: 'Privacy policy' }[lang] }
    const title = car ? `${car.brand} ${car.model} ${car.year} — AVTOBREND` : part && names[part] ? `${names[part]} — AVTOBREND` : `AVTOBREND — ${TAG[lang] || TAG.uz}`
    document.title = title
    initAnalytics()
    trackPage(pathname, title)
  }, [pathname, lang, cars])

  // Первый вход: экран выбора языка UZ / RU / EN
  if (!lang) return <LangGate />

  return (
    <>
      <Header />
      <main>
        {/* Тяжёлые страницы (карта, форма) загружаются только когда их открывают — главная открывается быстрее */}
        <Suspense fallback={<div className="sec page-top" style={{ minHeight: '60vh' }} />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/car/:id" element={<CarPage />} />
          <Route path="/delivery" element={<Delivery />} />
          <Route path="/delivery/:id" element={<Delivery />} />
          <Route path="/track/:orderId" element={<Track />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/add" element={canEdit ? <AddCar /> : <AdminOnly lang={lang} />} />
          <Route path="/edit/:id" element={canEdit ? <AddCar /> : <AdminOnly lang={lang} />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </main>
      <Footer />
      <Fab />
      <AiChat />
      {inTelegram && <TabBar />}
      {toast && <div className="toast" key={toast.id}>{toast.msg}</div>}
    </>
  )
}

function AdminOnly({ lang }) {
  const A = ADMIN_T[lang] || ADMIN_T.ru
  return <section className="sec page-top admin"><h1 className="h1">{A.title}</h1><AdminLogin note={A.needLogin} /></section>
}
