import { useState, useEffect } from 'react'
import { useI18n } from '../i18n'
import { usd, uzs, monthly } from '../store'

// Калькулятор рассрочки/автокредита
export default function Calculator({ price: initial = 15000 }) {
  const { t } = useI18n()
  const [price, setPrice] = useState(initial)
  const [downPct, setDownPct] = useState(30)
  const [term, setTerm] = useState(36)
  const [rate, setRate] = useState(24)
  useEffect(() => setPrice(initial), [initial])

  const down = (price * downPct) / 100
  const m = monthly(price, down, term, rate)
  const over = m * term - (price - down)

  return (
    <div className="calc">
      <div className="calc-inputs">
        <label>{t.calc.price}<b>{usd(price)}</b>
          <input type="range" min="3000" max="80000" step="100" value={price} onChange={(e) => setPrice(+e.target.value)} />
        </label>
        <label>{t.calc.down}<b>{downPct}% · {usd(down)}</b>
          <input type="range" min="0" max="80" step="5" value={downPct} onChange={(e) => setDownPct(+e.target.value)} />
        </label>
        <label>{t.calc.term}
          <div className="seg">
            {[12, 24, 36, 48, 60].map((n) => (
              <button key={n} className={term === n ? 'on' : ''} onClick={() => setTerm(n)}>{n} {t.calc.months}</button>
            ))}
          </div>
        </label>
        <label>{t.calc.rate}<b>{rate}%</b>
          <input type="range" min="0" max="36" step="1" value={rate} onChange={(e) => setRate(+e.target.value)} />
        </label>
      </div>
      <div className="calc-out">
        <span>{t.calc.monthly}</span>
        <div className="calc-big">{usd(m)}</div>
        <span className="muted">{uzs(m)}</span>
        <div className="calc-line"><span>{t.calc.total}</span><b>{usd(over)}</b></div>
        <p className="small muted">{t.calc.note}</p>
      </div>
    </div>
  )
}
