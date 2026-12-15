import { useEffect, useState } from 'react'
import { useI18n } from '../i18n'
import { useStore } from '../store'
import { EXTRA } from '../extra'
import { sendLead } from '../api'
import Consent from './Consent'
import { tgName } from '../telegram'
import { goal } from '../analytics'
import { SITE, telHref } from '../../shared/siteConfig.js'

export function LeadModal({ car, mode = 'call', onClose }) {
  const { lang } = useI18n()
  const X = EXTRA[lang]
  const { notify } = useStore()
  const [f, setF] = useState({ name: tgName(), phone: '+998', date: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  const submit = (e) => {
    e.preventDefault()
    if (f.name.trim().length < 2 || f.phone.replace(/\D/g, '').length < 9) return notify(X.fill)
    try {
      const l = JSON.parse(localStorage.getItem('autodrive.leads') || '[]')
      l.unshift({ ...f, mode, car: car ? car.id : null, at: Date.now() })
      localStorage.setItem('autodrive.leads', JSON.stringify(l))
    } catch {}
    goal(mode === 'drive' ? 'test_drive' : 'callback')
    sendLead('lead', { ...f, mode, car: car ? `${car.brand} ${car.model}` : '', lang }) // → Telegram
    notify(X.sent)
    onClose()
  }
  return (
    <div className="modal-bg" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <button type="button" className="modal-x" onClick={onClose}>✕</button>
        <h3>{mode === 'drive' ? X.testDrive : X.callback}{car ? ` — ${car.brand} ${car.model}` : ''}</h3>
        <input className="input" placeholder={X.name} value={f.name} onChange={set('name')} autoFocus />
        <input className="input" type="tel" placeholder={X.phone} value={f.phone} onChange={set('phone')} />
        {mode === 'drive' && <input className="input" type="datetime-local" value={f.date} onChange={set('date')} />}
        <button className="btn btn-primary btn-block">{X.send}</button>
        <Consent onNav={onClose} />
      </form>
    </div>
  )
}

export default function Fab() {
  const { lang } = useI18n()
  const X = EXTRA[lang]
  const [show, setShow] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const h = () => setShow(window.scrollY > 500)
    window.addEventListener('scroll', h, { passive: true })
    return () => window.removeEventListener('scroll', h)
  }, [])
  return (
    <>
      <div className="fab">
        {show && <button className="fab-b" title={X.up} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>}
        <a className="fab-b" href={telHref()} title={SITE.phone} aria-label={SITE.phone}>📞</a>
        <button className="fab-b fab-main" title={X.callback} onClick={() => setOpen(true)}>💬</button>
      </div>
      {open && <LeadModal onClose={() => setOpen(false)} />}
    </>
  )
}
