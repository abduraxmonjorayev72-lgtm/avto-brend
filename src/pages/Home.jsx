import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useI18n } from '../i18n'
import { useStore } from '../store'
import CatalogGrid from '../components/CatalogGrid'
import { EXTRA } from '../extra'
import Calculator from '../components/Calculator'

export default function Home() {
  const { t, lang } = useI18n()
  const X = EXTRA[lang]
  const { cars } = useStore()
  const nav = useNavigate()
  const [open, setOpen] = useState(0)
  const pics = cars.slice(0, 4)
  const brands = [...new Set(cars.map((c) => c.brand))]

  return (
    <>
      {/* ===== HERO ===== */}
      <section className="hero">
        <div className="hero-text">
          <div className="kicker">● {t.hero.kicker}</div>
          <h1 className="mega">
            <span>{t.hero.t1}</span>
            <span className="outline">{t.hero.t2}</span>
            <span className="hl">{t.hero.t3}</span>
          </h1>
          <p className="lead">{t.hero.sub}</p>
          <div className="hero-cta">
            <button className="btn btn-primary btn-lg" onClick={() => nav('/catalog')}>{t.hero.cta} →</button>
            <button className="btn btn-ghost btn-lg" onClick={() => document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' })}>{t.hero.cta2}</button>
          </div>
          <div className="stats">
            <div><b>{cars.length}</b><span>{t.hero.stat1}</span></div>
            <div><b>14</b><span>{t.hero.stat2}</span></div>
            <div><b>7</b><span>{t.hero.stat3}</span></div>
          </div>
        </div>
        <div className="hero-mosaic">
          {pics.map((c, i) => (
            <Link key={c.id} to={`/car/${c.id}`} className={`mos mos-${i}`}>
              <img src={c.img} alt={c.model} />
              <span>{c.model}</span>
            </Link>
          ))}
          <div className={'hero-sticker' + (lang === 'ru' ? ' long' : '')}>🚚<br />{{ uz: 'BEPUL', ru: 'БЕСПЛАТНО', en: 'FREE' }[lang] || 'BEPUL'}<br />≤20 km</div>
        </div>
      </section>

      {/* ===== бегущая строка ===== */}
      <div className="marquee" aria-hidden>
        <div className="marquee-track">
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k}>MERCEDES ✦ BMW ✦ AUDI ✦ PORSCHE ✦ TOYOTA ✦ LEXUS ✦ TESLA ✦ RANGE ROVER ✦ KIA ✦ HYUNDAI ✦ CHEVROLET ✦ </span>
          ))}
        </div>
      </div>

      <section className="sec brands-sec">
        <h2 className="h2">{X.brands}</h2>
        <p className="muted">{X.brandsSub}</p>
        <div className="brand-row">
          {brands.map((b) => <Link key={b} to={`/catalog?brand=${encodeURIComponent(b)}`} className="brand-chip">{b}<i>{cars.filter((c) => c.brand === b).length}</i></Link>)}
        </div>
      </section>

      {/* ===== КАТАЛОГ ===== */}
      <section className="sec" id="catalog">
        <div className="sec-head">
          <h2 className="h2">{t.sec.catalog}<sup>{cars.length}</sup></h2>
          <p className="muted">{t.sec.catalogSub}</p>
        </div>
        <CatalogGrid />
      </section>

      {/* ===== КАК РАБОТАЕТ ДОСТАВКА ===== */}
      <section className="sec sec-dark" id="how">
        <div className="sec-head">
          <h2 className="h2">{t.sec.how}</h2>
          <p>{t.sec.howSub}</p>
        </div>
        <div className="steps">
          {t.how.map(([h, p], i) => (
            <div className="step" key={i}>
              <div className="step-n">0{i + 1}</div>
              <h3>{h}</h3>
              <p>{p}</p>
            </div>
          ))}
        </div>
        <div className="center"><button className="btn btn-yellow btn-lg" onClick={() => nav('/delivery')}>📍 {t.nav.delivery} →</button></div>
      </section>

      {/* ===== КАЛЬКУЛЯТОР ===== */}
      <section className="sec">
        <div className="sec-head">
          <h2 className="h2">{t.sec.calc}</h2>
          <p className="muted">{t.sec.calcSub}</p>
        </div>
        <Calculator />
      </section>

      {/* ===== ОТЗЫВЫ ===== */}
      <section className="sec sec-blue">
        <h2 className="h2">{t.sec.reviews}</h2>
        <div className="reviews">
          {t.reviews.map(([who, txt], i) => (
            <blockquote key={i}><p>“{txt}”</p><cite>★★★★★ — {who}</cite></blockquote>
          ))}
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section className="sec">
        <h2 className="h2">{t.sec.faq}</h2>
        <div className="faq">
          {t.faq.map(([q, a], i) => (
            <div key={i} className={'faq-i' + (open === i ? ' open' : '')}>
              <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}><span>{q}</span><b className="faq-ic" aria-hidden="true" /></button>
              {open === i && <p>{a}</p>}
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
