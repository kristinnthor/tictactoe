import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Wordmark } from '../components/Wordmark'
import { LanguageToggle } from '../components/LanguageToggle'
import { useT, type TFunc } from '../lib/i18n'
import './AboutPage.css'

/** Renders our tiny markup: <x>X</x>, <o>O</o>, <b>bold</b>. */
function rich(text: string): ReactNode {
  const parts = text.split(/(<(?:x|o|b)>.*?<\/(?:x|o|b)>)/g)
  return parts.map((part, i) => {
    const m = part.match(/^<(x|o|b)>(.*?)<\/\1>$/)
    if (!m) return <Fragment key={i}>{part}</Fragment>
    const [, tag, inner] = m
    if (tag === 'x') return <b key={i} className="mark-x">{inner}</b>
    if (tag === 'o') return <b key={i} className="mark-o">{inner}</b>
    return <b key={i}>{inner}</b>
  })
}

function Section({ t, id, keys }: { t: TFunc; id: string; keys: string[] }) {
  return (
    <section className="about__section" aria-labelledby={id}>
      <h2 id={id} className="about__heading">
        {t(`about.${id}.h`)}
      </h2>
      <ul className="about__list">
        {keys.map((k) => (
          <li key={k}>{rich(t(`about.${id}.${k}`))}</li>
        ))}
      </ul>
    </section>
  )
}

export function AboutPage() {
  const { t } = useT()
  return (
    <main className="about">
      <header className="about__marquee">
        <Wordmark as="div" />
      </header>

      <h1 className="about__title">{t('about.title')}</h1>
      <p className="about__lede">{t('about.lede')}</p>

      <Section t={t} id="rules" keys={['1', '2', '3', '4']} />
      <Section t={t} id="invite" keys={['1', '2', '3', '4']} />
      <Section t={t} id="install" keys={['1', '2', '3']} />

      <div className="about__foot">
        <Link to="/" className="about__back">
          {t('about.back')}
        </Link>
        <LanguageToggle />
      </div>
    </main>
  )
}
