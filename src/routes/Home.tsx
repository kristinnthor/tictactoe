import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Wordmark } from '../components/Wordmark'
import { LanguageToggle } from '../components/LanguageToggle'
import { isOnlineConfigured } from '../lib/supabase'
import { startOnlineGame } from '../hooks/useOnlineGame'
import { getNames, setNames, DEFAULT_NAMES } from '../lib/prefs'
import { useT } from '../lib/i18n'
import { marksFor, type Mark } from '../lib/game'
import type { Difficulty } from '../lib/ai'
import './Home.css'

type Setup = null | 'local' | 'cpu' | 'online'

export function Home() {
  const navigate = useNavigate()
  const { t } = useT()
  const [setup, setSetup] = useState<Setup>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [advanced, setAdvanced] = useState(false)

  const stored = getNames()
  // Show localized placeholders instead of the stored English defaults.
  const unset = (m: Mark) => (stored[m] === DEFAULT_NAMES[m] ? '' : stored[m])
  const [players, setPlayers] = useState(2)
  const [names, setLocalNames] = useState<Record<Mark, string>>({
    X: unset('X'),
    O: unset('O'),
    Y: unset('Y'),
    Z: unset('Z'),
  })
  const [you, setYou] = useState(unset('X'))
  const [mark, setMark] = useState<Mark>('X')
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')

  const invite = async () => {
    setError(null)
    setCreating(true)
    try {
      const id = await startOnlineGame(advanced ? 'advanced' : 'classic', players)
      navigate(`/online/${id}`)
    } catch {
      setError(t('home.error'))
      setCreating(false)
    }
  }

  const startLocal = () => {
    const chosen = marksFor(players)
    const merged = { ...getNames() }
    const params = new URLSearchParams({ p: String(players) })
    for (const m of chosen) {
      const val = names[m].trim() || t(`names.player${m}`)
      merged[m] = val
      params.set(m.toLowerCase(), val)
    }
    if (advanced) params.set('v', 'advanced')
    setNames(merged)
    navigate(`/play?${params.toString()}`)
  }

  const startCpu = () => {
    const name = you.trim() || t('names.you')
    const v = advanced ? '&v=advanced' : ''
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
              onClick={() => setSetup('online')}
              disabled={!isOnlineConfigured}
            >
              <span className="mode__icon" aria-hidden="true">⚡</span>
              <span className="mode__label">{t('home.online.label')}</span>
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

      {setup === 'online' && (
        <form className="setup" onSubmit={(e) => { e.preventDefault(); invite() }}>
          <h2 className="setup__title">{t('home.online.label')}</h2>
          <fieldset className="setup__group">
            <legend className="setup__label">{t('setup.players')}</legend>
            <div className="segmented">
              {[2, 3, 4].map((n) => (
                <button type="button" key={n} className={`seg ${players === n ? 'is-on' : ''}`} onClick={() => setPlayers(n)} aria-pressed={players === n}>
                  {n}
                </button>
              ))}
            </div>
            <span className="setup__hint">{t('setup.boardSize', { n: players + 1 })}</span>
          </fieldset>
          {error && <p className="home__error" role="alert">{error}</p>}
          <div className="setup__actions">
            <button type="button" className="btn btn--ghost" onClick={() => { setSetup(null); setError(null) }}>{t('setup.back')}</button>
            <button type="submit" className="btn btn--primary" disabled={creating}>
              {creating ? t('home.online.starting') : t('setup.createGame')}
            </button>
          </div>
        </form>
      )}

      {setup === 'local' && (
        <form className="setup" onSubmit={(e) => { e.preventDefault(); startLocal() }}>
          <h2 className="setup__title">{t('setup.local.title')}</h2>

          <fieldset className="setup__group">
            <legend className="setup__label">{t('setup.players')}</legend>
            <div className="segmented">
              {[2, 3, 4].map((n) => (
                <button type="button" key={n} className={`seg ${players === n ? 'is-on' : ''}`} onClick={() => setPlayers(n)} aria-pressed={players === n}>
                  {n}
                </button>
              ))}
            </div>
            <span className="setup__hint">{t('setup.boardSize', { n: players + 1 })}</span>
          </fieldset>

          {marksFor(players).map((m) => (
            <label className="setup__field" key={m}>
              <span className={`setup__label mark-${m.toLowerCase()}`}>{t(`names.player${m}`)}</span>
              <input
                className="setup__input"
                value={names[m]}
                maxLength={16}
                onChange={(e) => setLocalNames((s) => ({ ...s, [m]: e.target.value }))}
                placeholder={t(`names.player${m}`)}
              />
            </label>
          ))}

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
