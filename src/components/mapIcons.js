import L from 'leaflet'

// Свои иконки-маркеры (без картинок Leaflet — так не ломается сборка Vite)
const mk = (html, cls, size = [44, 44], anchor = [22, 44]) =>
  L.divIcon({ html, className: 'mk ' + cls, iconSize: size, iconAnchor: anchor })

export const pinIcon = mk('<div class="mk-pin"><span>P</span></div>', 'mk-home')
export const shopIcon = mk('<div class="mk-shop">AB</div>', 'mk-shop-w', [44, 44], [22, 22])
export const truckIcon = mk('<div class="mk-truck">🚚</div>', 'mk-truck-w', [52, 52], [26, 26])
export const carDoneIcon = mk('<div class="mk-pin done"><span>🚗</span></div>', 'mk-home')

// Карта: если в .env задан VITE_MAPTILER_KEY — надёжные тайлы MapTiler (бесплатный тариф, потом платный),
// иначе бесплатные CARTO (подходят для небольшого трафика).
const MT = import.meta.env?.VITE_MAPTILER_KEY
export const TILE = MT
  ? `https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}{r}.png?key=${MT}`
  // CARTO теперь требует ключ (вместо карты — «API KEY REQUIRED»), поэтому без ключа — OpenStreetMap
  : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const ATTR = MT
  ? '&copy; MapTiler &copy; OpenStreetMap'
  : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
