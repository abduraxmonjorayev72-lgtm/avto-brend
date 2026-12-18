// Расчёт расстояния и стоимости доставки — один и тот же код для сайта и сервера,
// чтобы сервер сам пересчитывал цену заказа и не верил цифрам из браузера.

// Шоурум — точка, откуда едет эвакуатор (Ташкент)
export const SHOWROOM = { lat: 41.347963, lng: 69.247672 } // Kichik Halqa yo‘li, 165 (Google Maps nuqtasi egasidan)

// Расстояние между двумя точками по прямой (формула гаверсинуса), км
export function distanceKm(a, b) {
  const R = 6371, rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

// Примерный путь по дороге ≈ ×1.3 от прямой
export const roadKm = (km) => km * 1.3

// Стоимость доставки: 20 км по дороге бесплатно, дальше $0.8 за км
export function deliveryCost(km) {
  const road = roadKm(km)
  return road <= 20 ? 0 : Math.round((road - 20) * 0.8)
}

// Точка доставки должна быть в Узбекистане (с небольшим запасом)
export const inUzbekistan = (p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lng) && p.lat > 37 && p.lat < 46 && p.lng > 55.9 && p.lng < 73.2
