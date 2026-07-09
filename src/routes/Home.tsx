import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Wordmark } from '../components/Wordmark'
import { isOnlineConfigured } from '../lib/supabase'
import { startOnlineGame } from '../hooks/useOnlineGame'
import { getNames, setNames } from '../lib/prefs'
import type { Difficulty } from '../lib/ai'
import type { Mark } from '../lib/game'
import './Home.css'

type Setup = null | 'local' | 'cpu'

export function Home() {
  const navigate = useNavigate()
  const [setup, setSetup] = useState<Setup>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const stored = getNames()
  const [nameX, setNameX] = useState(stored.x)
  const [nameO, setNameO] = useState(stored.o)
  const [you, setYou] = useState(stored.x)
  const [mark, setMark] = useState<Mark>('X')
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')

  const invite = async () => {
    setError(null)
    setCreating(true)
    try {
      navigate(`/online/${await startOnlineGame()}`)
    } catch {
      setError('Couldn’t start an online game. Check your connection and try again.')
      setCreating(false)
    }
  }

  const startLocal = () => {
    const x = nameX.trim() || 'Player X'
    const o = nameO.trim() || 'Player O'
    setNames({ x, o })
    navigate(`/play?x=${encodeURIComponent(x)}&o=${encodeURIComponent(o)}`)
  }

  const startCpu = () => {
    const name = you.trim() || 'You'
    setNames({ ...getNames(), x: mark === 'X' ? name : getNames().x })
    navigate(`/cpu?diff=${difficulty}&mark=${mark}&name=${encodeURIComponent(name)}`)
  }

  return (
    <main className="home">
      <header className="home__marquee">
        <Wordmark />
      </header>
      <p className="home__tagline">Line ’em up. Light ’em up.</p>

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
              <span className="mode__label">{creating ? 'Starting…' : 'Invite a friend'}</span>
              <span className="mode__sub">
                {isOnlineConfigured ? 'Play live over a link or QR' : 'Online play unavailable'}
              </span>
            </button>

            <button type="button" className="mode mode--local" onClick={() => setSetup('local')}>
              <span className="mode__icon" aria-hidden="true">👥</span>
              <span className="mode__label">Pass &amp; play</span>
              <span className="mode__sub">Two players, one phone</span>
            </button>

            <button type="button" className="mode mode--cpu" onClick={() => setSetup('cpu')}>
              <span className="mode__icon" aria-hidden="true">🤖</span>
              <span className="mode__label">Vs computer</span>
              <span className="mode__sub">Beat the machine</span>
            </button>
          </div>
          {error && <p className="home__error" role="alert">{error}</p>}
          <Link to="/about" className="home__about">How to play →</Link>
        </>
      )}

      {setup === 'local' && (
        <form
          className="setup"
          onSubmit={(e) => {
            e.preventDefault()
            startLocal()
          }}
        >
          <h2 className="setup__title">Pass &amp; play</h2>
          <label className="setup__field">
            <span className="setup__label mark-x">Player X</span>
            <input className="setup__input" value={nameX} maxLength={16} onChange={(e) => setNameX(e.target.value)} placeholder="Player X" />
          </label>
          <label className="setup__field">
            <span className="setup__label mark-o">Player O</span>
            <input className="setup__input" value={nameO} maxLength={16} onChange={(e) => setNameO(e.target.value)} placeholder="Player O" />
          </label>
          <div className="setup__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setSetup(null)}>Back</button>
            <button type="submit" className="btn btn--primary">Start</button>
          </div>
        </form>
      )}

      {setup === 'cpu' && (
        <form
          className="setup"
          onSubmit={(e) => {
            e.preventDefault()
            startCpu()
          }}
        >
          <h2 className="setup__title">Vs computer</h2>
          <label className="setup__field">
            <span className="setup__label">Your name</span>
            <input className="setup__input" value={you} maxLength={16} onChange={(e) => setYou(e.target.value)} placeholder="You" />
          </label>

          <fieldset className="setup__group">
            <legend className="setup__label">Play as</legend>
            <div className="segmented">
              {(['X', 'O'] as Mark[]).map((m) => (
                <button
                  type="button"
                  key={m}
                  className={`seg seg--${m.toLowerCase()} ${mark === m ? 'is-on' : ''}`}
                  onClick={() => setMark(m)}
                  aria-pressed={mark === m}
                >
                  {m}
                </button>
              ))}
            </div>
            <span className="setup__hint">X moves first</span>
          </fieldset>

          <fieldset className="setup__group">
            <legend className="setup__label">Difficulty</legend>
            <div className="segmented">
              {(['easy', 'medium', 'impossible'] as Difficulty[]).map((d) => (
                <button
                  type="button"
                  key={d}
                  className={`seg ${difficulty === d ? 'is-on' : ''}`}
                  onClick={() => setDifficulty(d)}
                  aria-pressed={difficulty === d}
                >
                  {d}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="setup__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setSetup(null)}>Back</button>
            <button type="submit" className="btn btn--primary">Start</button>
          </div>
        </form>
      )}
    </main>
  )
}
