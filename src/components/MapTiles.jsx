import { useRef, useState } from 'react'
import { TileLayer } from 'react-leaflet'
import { useI18n } from '../i18n'
import { TILE, ATTR } from './mapIcons'

// Слой карты. Если картинки карты не загрузились (нет интернета или их блокирует
// окно предпросмотра), рисуем сетку улиц-заглушку и пишем почему — точку всё равно можно ставить.
const MSG = {
  uz: 'Xarita rasmlari yuklanmadi (internet yoki ko‘rish oynasi cheklovi). Nuqtani baribir bosib qo‘yish mumkin — masofa va narx hisoblanadi.',
  ru: 'Подложка карты не загрузилась (нет интернета или ограничение окна предпросмотра). Точку всё равно можно поставить — расстояние и цена посчитаются.',
  en: 'Map images did not load (no internet or a preview-window restriction). You can still click to set the point — distance and price are calculated.',
}

const SHORT = { uz: 'Xarita rasmlari yuklanmadi (internet yoki ko‘rish oynasi cheklovi).', ru: 'Подложка карты не загрузилась (нет интернета или ограничение окна предпросмотра).', en: 'Map images did not load (no internet or a preview-window restriction).' }

export default function MapTiles({ short = false }) {
  const { lang } = useI18n()
  const [failed, setFailed] = useState(false)
  const stats = useRef({ ok: 0, bad: 0 })
  return (
    <>
      <TileLayer
        url={TILE}
        attribution={ATTR}
        maxZoom={19}
        eventHandlers={{
          tileload: () => { stats.current.ok++; if (failed) setFailed(false) },
          tileerror: () => { if (++stats.current.bad >= 4 && stats.current.ok === 0) setFailed(true) },
        }}
      />
      {failed && <div className="map-fallback"><p>🗺 {(short ? SHORT : MSG)[lang] || MSG.ru}</p></div>}
    </>
  )
}
