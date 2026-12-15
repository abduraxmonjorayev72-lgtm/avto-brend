import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'

// Короткая строка согласия под кнопками отправки заявки
const T = {
  uz: ['Yuborish orqali siz ', 'maxfiylik siyosati', 'ga rozilik bildirasiz.'],
  ru: ['Отправляя заявку, вы соглашаетесь с ', 'политикой конфиденциальности', '.'],
  en: ['By sending, you agree to the ', 'privacy policy', '.'],
}
export default function Consent({ onNav }) {
  const { lang } = useI18n()
  const [a, b, c] = T[lang] || T.uz
  return <p className="consent">{a}<Link to="/privacy" onClick={onNav}>{b}</Link>{c}</p>
}
