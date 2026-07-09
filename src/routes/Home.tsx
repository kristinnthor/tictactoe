import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Wordmark } from '../components/Wordmark'
import { LanguageToggle } from '../components/LanguageToggle'
import { isOnlineConfigured } from '../lib/supabase'
import { startOnlineGame } from '../hooks/useOnlineGame'
import { getNames, setNames, DEFAULT_NAMES } from '../lib/prefs'
import { useT } from '../lib/i18n'
import type { Difficulty } from '../lib/ai'
import type { Mark } from '../lib/game'
import './Home.css'

type Setup = null | 'local' | 'cpu'

// Treat the stored English defaults as "unset" so localized placeholders show.
const unset = (v: string) => (v === DEFAULT_NAMES.x || v === DEFAULT_NAMES.o ? '' : v)

export function Home() {
  const navigate = useNavigate()
  const { t } = useT()
  const [setup, setSetup] = useState<Setup>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [advanced, setAdvanced] = useState(false)
  const v = advanced ? '&v=advanced' : ''

  const stored = getNames()
  const [nameX, setNameX] = useState(unset(stored.x))
  const [nameO, setNameO] = useState(unset(stored.o))
  const [you, setYou] = useState(unset(stored.x))
  const [mark, setMark] = useState<Mark>('X')
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')

  const invite = async () => {
    setError(null)
    setCreating(true)
    try {
      navigate(`/online/${await startOnlineGame(advanced ? 'advanced' : 'classic')}`)
    } catch {
      setError(t('home.error'))
      setCreating(false)
    }
  }

  const startLocal = () => {
    const x = nameX.trim() || t('names.playerX')
    const o = nameO.trim() || t('names.playerO')
    setNames({ x, o })
    navigate(`/play?x=${encodeURIComponent(x)}&o=${encodeURIComponent(o)}${v}`)
  }

  const startCpu = () => {
    const name = you.trim() || t('names.you')
    navigate(`/cpu?diff=${difficulty}&mark=${mark}&name=${encodeURIComponent(name)}${v}`)
  }

  return (
    <main className="home">
      <header className="home__marquee">
        <Wordmark />
      </header>
      <p className="home__tagline">{t('home.tagline')}</p>

      {setup === null && (
        <>
          <div className="home__modes">
            <button
              type="button"
              className="mode mode--online"
              onClick={invite}
              disabled={!isOnlineConfigured || creating}
            >
              <span className="mode__icon" aria-hidden="true">⚡</span>
              <span className="mode__label">
                {creating ? t('home.online.starting') : t('home.online.label')}
              </span>
              <span className="mode__sub">
                {isOnlineConfigured ? t('home.online.sub') : t('home.online.unavailable')}
              </span>
            </button>

            <button type="button" className="mode mode--local" onClick={() => setSetup('local')}>
              <span className="mode__icon" aria-hidden="true">👥</span>
              <span className="mode__label">{t('home.local.label')}</span>
              <span className="mode__sub">{t('home.local.sub')}</span>
            </button>

            <button type="button" className="mode mode--cpu" onClick={() => setSetup('cpu')}>
              <span className="mode__icon" aria-hidden="true">🤖</span>
              <span className="mode__label">{t('home.cpu.label')}</span>
              <span className="mode__sub">{t('home.cpu.sub')}</span>
            </button>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={advanced}
            className={`vanish-toggle ${advanced ? 'is-on' : ''}`}
            onClick={() => setAdvanced((a) => !a)}
          >
            <span className="vanish-toggle__track" aria-hidden="true">
              <span className="vanish-toggle__thumb" />
            </span>
            <span className="vanish-toggle__text">
              <span className="vanish-toggle__label">{t('variant.advanced')}</span>
              <span className="vanish-toggle__sub">{t('variant.advanced.sub')}</span>
            </span>
          </button>

          {error && <p className="home__error" role="alert">{error}</p>}
          <div className="home__foot">
            <Link to="/about" className="home__about">{t('home.howToPlay')}</Link>
            <LanguageToggle />
          </div>
        </>
      )}

      {setup === 'local' && (
        <form className="setup" onSubmit={(e) => { e.preventDefault(); startLocal() }}>
          <h2 className="setup__title">{t('setup.local.title')}</h2>
          <label className="setup__field">
            <span className="setup__label mark-x">{t('names.playerX')}</span>
            <input className="setup__input" value={nameX} maxLength={16} onChange={(e) => setNameX(e.target.value)} placeholder={t('names.playerX')} />
          </label>
          <label className="setup__field">
            <span className="setup__label mark-o">{t('names.playerO')}</span>
            <input className="setup__input" value={nameO} maxLength={16} onChange={(e) => setNameO(e.target.value)} placeholder={t('names.playerO')} />
          </label>
          <div className="setup__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setSetup(null)}>{t('setup.back')}</button>
            <button type="submit" className="btn btn--primary">{t('setup.start')}</button>
          </div>
        </form>
      )}

      {setup === 'cpu' && (
        <form className="setup" onSubmit={(e) => { e.preventDefault(); startCpu() }}>
          <h2 className="setup__title">{t('setup.cpu.title')}</h2>
          <label className="setup__field">
            <span className="setup__label">{t('setup.yourName')}</span>
            <input className="setup__input" value={you} maxLength={16} onChange={(e) => setYou(e.target.value)} placeholder={t('names.you')} />
          </label>

          <fieldset className="setup__group">
            <legend className="setup__label">{t('setup.playAs')}</legend>
            <div className="segmented">
              {(['X', 'O'] as Mark[]).map((m) => (
                <button type="button" key={m} className={`seg seg--${m.toLowerCase()} ${mark === m ? 'is-on' : ''}`} onClick={() => setMark(m)} aria-pressed={mark === m}>
                  {m}
                </button>
              ))}
            </div>
            <span className="setup__hint">{t('setup.xFirst')}</span>
          </fieldset>

          <fieldset className="setup__group">
            <legend className="setup__label">{t('setup.difficulty')}</legend>
            <div className="segmented">
              {(['easy', 'medium', 'impossible'] as Difficulty[]).map((d) => (
                <button type="button" key={d} className={`seg ${difficulty === d ? 'is-on' : ''}`} onClick={() => setDifficulty(d)} aria-pressed={difficulty === d}>
                  {t(`difficulty.${d}`)}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="setup__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setSetup(null)}>{t('setup.back')}</button>
            <button type="submit" className="btn btn--primary">{t('setup.start')}</button>
          </div>
        </form>
      )}
    </main>
  )
}
