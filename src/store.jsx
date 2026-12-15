import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import { SEED_CARS, UZS_RATE } from './data/cars'
import { api } from './api'
import { withFolderPhotos } from './folderPhotos'

// Глобальное состояние: машины, избранное, сравнение, заказы доставки, уведомления.
// Всё сохраняется в localStorage — сайт работает без сервера.
const Ctx = createContext(null)

function usePersisted(key, initial) {
  const [v, setV] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      const val = raw ? JSON.parse(raw) : initial
      // FIX: испорченные данные в браузере (null, строка вместо списка) не должны ломать сайт
      if (Array.isArray(initial) !== Array.isArray(val) || (initial && typeof initial === 'object' && (val === null || typeof val !== 'object'))) return initial
      return val
    } catch { return initial }
  })
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(v)) } catch {}
  }, [key, v])
  return [v, setV]
}

export function StoreProvider({ children }) {
  const [cars, setCars] = usePersisted('autodrive.cars.v1', SEED_CARS)
  useEffect(() => {
    try {
      if (localStorage.getItem('autodrive.seed.v2')) return
      localStorage.setItem('autodrive.seed.v2', '1')
      setCars((l) => [...SEED_CARS.filter((s) => !l.some((c) => c.id === s.id)), ...l])
    } catch {}
  }, [])
  const [favs, setFavs] = usePersisted('autodrive.favs', [])
  const [cmp, setCmp] = usePersisted('autodrive.cmp', [])
  const [orders, setOrders] = usePersisted('autodrive.orders', [])
  const [toast, setToast] = useState(null)

  const notify = useCallback((msg) => {
    setToast({ msg, id: Date.now() })
  }, [])
  useEffect(() => {
    if (!toast) return
    const tm = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(tm)
  }, [toast])

  // ---- Общий каталог на сервере (если настроена база). Иначе — как раньше, в браузере. ----
  const [server, setServer] = useState(false)
  const [adminPass, setAdminPass] = useState(() => { try { return sessionStorage.getItem('autodrive.admin') || '' } catch { return '' } })
  const [adminInfo, setAdminInfo] = useState(() => { try { return JSON.parse(sessionStorage.getItem('autodrive.adminInfo') || 'null') } catch { return null } })
  useEffect(() => {
    let alive = true
    // Посетители получают каталог из кэша CDN (быстро), администратор — всегда свежий
    api(adminPass ? `cars?fresh=${Date.now()}` : 'cars').then((j) => {
      if (!alive || !Array.isArray(j?.cars)) return
      const gone = new Set(j.deleted || [])
      const own = [...j.cars].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      const ownIds = new Set(own.map((c) => c.id))
      const seed = SEED_CARS.filter((c) => !gone.has(c.id)).map((c) => (ownIds.has(c.id) ? own.find((o) => o.id === c.id) : c))
      setCars([...own.filter((c) => !SEED_CARS.some((x) => x.id === c.id)), ...seed])
      setSaleStatus(j.status || {})
      setServer(true)
    }).catch(() => {})
    return () => { alive = false }
  }, [])
  // Статус продажи: 'sale' (в продаже) | 'reserved' (забронирована заказом) | 'sold' (продана — скрыта из каталога)
  // С сервером — общий для всех; без сервера — в этом браузере.
  const [localSale, setLocalSale] = usePersisted('autodrive.carstatus.v1', {})
  const [saleStatus, setSaleStatus] = useState(null)
  const sales = server && saleStatus ? saleStatus : localSale
  // фото из папки rasmlar/<id>/ подставляются автоматически
  const allCars = useMemo(() => cars.map((c) => ({ ...withFolderPhotos(c), sale: sales[c.id] || 'sale' })), [cars, sales])
  const carsShown = useMemo(() => allCars.filter((c) => c.sale !== 'sold'), [allCars])
  const setCarSale = async (id, status, name = '') => {
    if (server) {
      await adminCall({ action: 'carstatus', id, status, name })
      setSaleStatus((m) => { const n = { ...(m || {}) }; if (status === 'sale') delete n[id]; else n[id] = status; return n })
    } else setLocalSale((m) => { const n = { ...m }; if (status === 'sale') delete n[id]; else n[id] = status; return n })
  }
  const [rate, setRateState] = useState(RATE)
  useEffect(() => {
    api('rate').then((j) => { if (j?.rate > 1000 && j.rate < 100000) { RATE = j.rate; setRateState(j.rate) } }).catch(() => {})
  }, [])
  const canEdit = !server || Boolean(adminPass)
  // Владелец может всё; помощник — добавлять/менять машины и статусы заказов, но не удалять
  const isOwner = !server || adminInfo?.role === 'owner'
  const login = async (password) => {
    const j = await api('cars', { method: 'POST', body: { action: 'check', password } })
    const info = { name: j.name, role: j.role }
    try { sessionStorage.setItem('autodrive.admin', password); sessionStorage.setItem('autodrive.adminInfo', JSON.stringify(info)) } catch {}
    setAdminPass(password)
    setAdminInfo(info)
  }
  const logout = () => { try { sessionStorage.removeItem('autodrive.admin'); sessionStorage.removeItem('autodrive.adminInfo') } catch {} setAdminPass(''); setAdminInfo(null) }
  const adminCall = async (body) => {
    try { return await api('cars', { method: 'POST', body: { ...body, password: adminPass } }) } catch (e) {
      if (e.status === 401) logout()
      throw e
    }
  }

  const putCar = (car) =>
    setCars((list) => (list.some((c) => c.id === car.id) ? list.map((c) => (c.id === car.id ? car : c)) : [car, ...list]))
  const saveCar = async (car) => {
    if (server) car = (await adminCall({ action: 'save', car, isNew: !cars.some((c) => c.id === car.id) })).car
    putCar(car)
    return car
  }
  const deleteCar = async (id) => {
    if (server) await adminCall({ action: 'delete', id })
    setCars((l) => l.filter((c) => c.id !== id))
    setFavs((l) => l.filter((x) => x !== id))
    setCmp((l) => l.filter((x) => x !== id))
  }
  const toggleFav = (id) => setFavs((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))
  const toggleCmp = (id) => {
    if (cmp.includes(id)) { setCmp(cmp.filter((x) => x !== id)); return true }
    if (cmp.length >= 3) return false
    setCmp([...cmp, id]); return true
  }
  const addOrder = (o) => {
    setOrders((l) => [o, ...l])
    // машина сразу «забронирована» — второй покупатель её не закажет
    if (server) setSaleStatus((m) => ({ ...(m || {}), [o.carId]: 'reserved' }))
    else setLocalSale((m) => ({ ...m, [o.carId]: 'reserved' }))
  }
  const releaseCar = (id) => { if (!server) setLocalSale((m) => { const n = { ...m }; delete n[id]; return n }) }

  return (
    <Ctx.Provider value={{ cars: carsShown, allCars, setCarSale, releaseCar, setSaleStatus, rate, saveCar, deleteCar, server, canEdit, isOwner, adminInfo, login, logout, adminCall, adminPass, favs, toggleFav, cmp, setCmp, toggleCmp, orders, addOrder, toast, notify }}>
      {children}
    </Ctx.Provider>
  )
}

export const useStore = () => useContext(Ctx)

export const usd = (n) => '$' + Math.round(n).toLocaleString('en-US').replace(/,/g, ' ')
// Все фото машины: главное + дополнительные (галерея)
export const photos = (c) => [...new Set([c?.img, ...(Array.isArray(c?.imgs) ? c.imgs : [])].filter((x) => typeof x === 'string' && x))]
// Цена в сумах: «125 235 000 so‘m»
const SUM = { uz: 'so‘m', ru: 'сум', en: 'UZS' }
// Курс: сначала из data/cars.js, потом обновляется по курсу ЦБ Узбекистана (api/rate)
let RATE = UZS_RATE
export const getRate = () => RATE
export const som = (n, lang = 'uz') => (Math.round((+n || 0) * RATE / 1000) * 1000).toLocaleString('en-US').replace(/,/g, ' ') + ' ' + (SUM[lang] || SUM.uz)
// Город: если не указан — Ташкент (шоурум)
const TASHKENT = { uz: 'Toshkent', ru: 'Ташкент', en: 'Tashkent' }
export const cityOf = (c, lang = 'uz') => (c?.city && String(c.city).trim()) || TASHKENT[lang] || TASHKENT.uz
export const uzs = (n) => '≈ ' + Math.round((n * RATE) / 1000).toLocaleString('en-US').replace(/,/g, ' ') + ' 000 UZS'

// Расстояние между двумя точками по прямой (формула гаверсинуса), км
export function distanceKm(a, b) {
  const R = 6371, rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

// Стоимость доставки: 20 км бесплатно, дальше $0.8 за км (по дороге ≈ ×1.3 от прямой)
export function deliveryCost(km) {
  const road = km * 1.3
  return road <= 20 ? 0 : Math.round((road - 20) * 0.8)
}

// Аннуитетный платёж
export function monthly(price, down, months, ratePct) {
  const body = Math.max(price - down, 0)
  const r = ratePct / 100 / 12
  if (!r) return body / months
  return (body * r) / (1 - Math.pow(1 + r, -months))
}
