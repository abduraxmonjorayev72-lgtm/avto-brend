import { LANGS, DICT, useI18n } from '../i18n'

// Полноэкранный выбор языка при первом заходе
export default function LangGate() {
  const { setLang } = useI18n()
  return (
    <div className="gate">
      <div className="gate-bg" aria-hidden>
        <span>AVTO</span><span>BREND</span>
      </div>
      <div className="gate-inner">
        <div className="logo logo-xl">AVTO<b>BREND</b></div>
        <h1 className="gate-title">Tilni tanlang<br />Выберите язык<br />Choose language</h1>
        <div className="gate-langs">
          {LANGS.map((l, i) => (
            <button key={l.code} className="gate-btn" style={{ animationDelay: `${0.15 + i * 0.1}s` }} onClick={() => setLang(l.code)}>
              <span className="gate-code">{l.label}</span>
              <span className="gate-name">{DICT[l.code].langName}</span>
              <span className="gate-arrow">→</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
