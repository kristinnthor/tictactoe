import { useT } from '../lib/i18n'
import './LanguageToggle.css'

/** A compact EN | IS switch. */
export function LanguageToggle() {
  const { lang, setLang, t } = useT()
  return (
    <button
      type="button"
      className="lang-toggle"
      onClick={() => setLang(lang === 'en' ? 'is' : 'en')}
      aria-label={t('lang.switchTo')}
      title={t('lang.switchTo')}
    >
      <span className={lang === 'en' ? 'is-on' : ''}>EN</span>
      <span aria-hidden="true" className="lang-toggle__sep">
        /
      </span>
      <span className={lang === 'is' ? 'is-on' : ''}>IS</span>
    </button>
  )
}
