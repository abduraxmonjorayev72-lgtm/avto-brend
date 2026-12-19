import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useStore, photos } from '../store'
import { saleT } from '../sale'

const EMPTY = { brand: '', model: '', img: '', imgs: [], city: '', price: '', year: 2024, mileage: 0, engine: '1.5', hp: 100, fuel: 'petrol', gear: 'auto', body: 'sedan', color: 'black', stock: true, desc: { ru: '', uz: '', en: '' } }

const MAX_PHOTOS = 10
const CITIES = ['Toshkent', 'Toshkent viloyati', 'Samarqand', 'Buxoro', 'Andijon', 'Farg‘ona', 'Namangan', 'Qarshi', 'Navoiy', 'Jizzax', 'Guliston', 'Termiz', 'Urganch', 'Nukus']
const T = {
  uz: { photos: 'Rasmlar', addPh: '+ Rasm qo‘shish', main: 'Asosiy', makeMain: 'Asosiy qilish', del: 'O‘chirish', max: `Ko‘pi bilan ${MAX_PHOTOS} ta rasm`, city: 'Shahar' },
  ru: { photos: 'Фото', addPh: '+ Добавить фото', main: 'Главное', makeMain: 'Сделать главным', del: 'Удалить', max: `Не больше ${MAX_PHOTOS} фото`, city: 'Город' },
  en: { photos: 'Photos', addPh: '+ Add photos', main: 'Main', makeMain: 'Make main', del: 'Remove', max: `Up to ${MAX_PHOTOS} photos`, city: 'City' },
}

// Сжимаем загруженное фото до 1200px (≈100–200 КБ), чтобы сайт грузился быстро
function fileToDataUrl(file) {
  return new Promise((res) => {
    const img = new Image()
    img.onerror = () => res('')
    img.onload = () => {
      const k = Math.min(1, 1200 / img.width)
      const cv = document.createElement('canvas')
      cv.width = img.width * k; cv.height = img.height * k
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height)
      res(cv.toDataURL('image/jpeg', 0.82))
    }
    img.src = URL.createObjectURL(file)
  })
}

export default function AddCar() {
  const { id } = useParams()
  // key: при переходе «Изменить» → «Добавить» форма создаётся заново, а не хранит старые данные
  return <AddCarForm key={id || 'new'} id={id} />
}

function slug(s) {
  return s.toLowerCase().trim().replace(/[^a-z0-9а-яё\u0400-\u04ff]+/gi, '-').replace(/^-+|-+$/g, '') || 'car'
}

function AddCarForm({ id }) {
  const { t, lang } = useI18n()
  const { allCars: cars, saveCar, notify, setCarSale } = useStore()
  const nav = useNavigate()
  const existing = cars.find((c) => c.id === id)
  const [f, setF] = useState(() => ({ ...EMPTY, ...existing, img: existing?.img || '', imgs: existing?.imgs || [], desc: { ...EMPTY.desc, ...existing?.desc } }))
  const P = T[lang] || T.uz
  const SL = saleT(lang)
  const [sale, setSale] = useState(existing?.sale || 'sale')
  const pics = photos(f)
  const setPics = (list) => setF((s) => ({ ...s, img: list[0] || '', imgs: list.slice(1, MAX_PHOTOS) }))
  const addFiles = async (files) => {
    const room = MAX_PHOTOS - pics.length
    const add = []
    for (const file of [...files].slice(0, Math.max(0, room))) { const d = await fileToDataUrl(file); if (d) add.push(d) }
    if (files.length > room) setErr(P.max)
    setF((s) => { const list = [...photos(s), ...add].slice(0, MAX_PHOTOS); return { ...s, img: list[0] || '', imgs: list.slice(1) } })
  }
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'number' ? +e.target.value : e.target.value })

  const save = () => {
    if (!f.brand.trim() || !f.model.trim() || !+f.price) return setErr(t.add.required)
    const car = { ...f, price: +f.price, id: existing?.id || `${slug(f.brand + '-' + f.model)}-${Date.now().toString(36)}` }
    setBusy(true)
    // поля, которые считает сайт, в карточку не сохраняем
    delete car.sale
    saveCar(car)
      .then(async (saved) => { if (sale !== (existing?.sale || 'sale')) await setCarSale(saved.id, sale, `${saved.brand} ${saved.model}`); return saved })
      .then((saved) => { notify(t.add.saved); nav(`/car/${saved.id}`) })
      .catch((e) => setErr('⚠️ ' + (e.status === 401 ? '401' : e.status === 413 ? 'Rasm juda katta / Фото слишком большое' : e.code || e.message)))
      .finally(() => setBusy(false))
  }

  return (
    <section className="sec page-top">
      <h1 className="h1">{existing ? t.add.editTitle : t.add.title}</h1>
      <div className="add-grid">
        <div className="add-photos">
          <label className="drop">
            {f.img ? <img src={f.img} alt="" /> : <span>📷<br />{t.add.upload}</span>}
            <input type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
          </label>
          <div className="ph-grid">
            {pics.map((src, i) => (
              <div key={src.slice(-40) + i} className={'ph' + (i === 0 ? ' main' : '')}>
                <img src={src} alt="" />
                {i === 0 ? <span className="ph-main">{P.main}</span> : <button type="button" className="ph-star" title={P.makeMain} aria-label={P.makeMain} onClick={() => setPics([src, ...pics.filter((_, j) => j !== i)])}>★</button>}
                <button type="button" className="ph-del" title={P.del} aria-label={P.del} onClick={() => setPics(pics.filter((_, j) => j !== i))}>✕</button>
              </div>
            ))}
            {pics.length < MAX_PHOTOS && (
              <label className="ph ph-add">{P.addPh}<input type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} /></label>
            )}
          </div>
          <p className="muted small">{P.photos}: {pics.length} / {MAX_PHOTOS}</p>
        </div>
        <div className="panel">
          <div className="row2">
            <label className="fld">{t.add.orUrl}<input className="input" placeholder="https://…" value={f.img.startsWith('data:') || f.img.startsWith('api/') ? '' : f.img} onChange={set('img')} /></label>
            <label className="fld">{P.city}
              <input className="input" list="uz-cities" placeholder="Toshkent" value={f.city || ''} onChange={set('city')} />
              <datalist id="uz-cities">{CITIES.map((c) => <option key={c} value={c} />)}</datalist>
            </label>
          </div>
          <div className="row2">
            <label className="fld">{t.add.brand}<input className="input" placeholder="Chevrolet" value={f.brand} onChange={set('brand')} /></label>
            <label className="fld">{t.add.model}<input className="input" placeholder="Tracker" value={f.model} onChange={set('model')} /></label>
          </div>
          <div className="row3">
            <label className="fld">{t.add.price}<input className="input" type="number" value={f.price} onChange={set('price')} /></label>
            <label className="fld">{t.car.year}<input className="input" type="number" value={f.year} onChange={set('year')} /></label>
            <label className="fld">{t.car.mileage}<input className="input" type="number" value={f.mileage} onChange={set('mileage')} /></label>
          </div>
          <div className="row3">
            <label className="fld">{t.car.engine}<input className="input" value={f.engine} onChange={set('engine')} /></label>
            <label className="fld">{t.car.hp}<input className="input" type="number" value={f.hp} onChange={set('hp')} /></label>
            <label className="fld">{t.car.color}
              <select className="input" value={f.color} onChange={set('color')}>{['black', 'white', 'silver', 'red', 'blue', 'green'].map((c) => <option key={c} value={c}>{t.car[c]}</option>)}</select>
            </label>
          </div>
          <div className="row3">
            <label className="fld">{t.car.fuel}
              <select className="input" value={f.fuel} onChange={set('fuel')}>{['petrol', 'gas', 'diesel', 'electric'].map((c) => <option key={c} value={c}>{t.car[c]}</option>)}</select>
            </label>
            <label className="fld">{t.car.gear}
              <select className="input" value={f.gear} onChange={set('gear')}>{['auto', 'manual'].map((c) => <option key={c} value={c}>{t.car[c]}</option>)}</select>
            </label>
            <label className="fld">{t.car.body}
              <select className="input" value={f.body} onChange={set('body')}>{['sedan', 'hatchback', 'suv', 'coupe'].map((c) => <option key={c} value={c}>{t.car[c]}</option>)}</select>
            </label>
          </div>
          <label className="fld">{SL.label}
            <select className="input" value={sale} onChange={(e) => setSale(e.target.value)}>{['sale', 'reserved', 'sold'].map((v) => <option key={v} value={v}>{SL[v]}</option>)}</select>
          </label>
          <label className="fld">{t.add.desc} ({lang.toUpperCase()})
            <textarea className="input" rows="3" value={f.desc?.[lang] || ''} onChange={(e) => setF({ ...f, desc: { ...f.desc, [lang]: e.target.value } })} />
          </label>
          {err && <p className="err">{err}</p>}
          <button className="btn btn-primary btn-lg btn-block" onClick={save} disabled={busy}>{t.add.save}</button>
        </div>
      </div>
    </section>
  )
}
