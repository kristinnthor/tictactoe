import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Wordmark } from '../components/Wordmark'
import { isOnlineConfigured } from '../lib/supabase'
import { startOnlineGame } from '../hooks/useOnlineGame'
import './Home.css'

export function Home() {
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const invite = async () => {
    setError(null)
    setCreating(true)
    try {
      const id = await startOnlineGame()
      navigate(`/online/${id}`)
    } catch {
      setError('Couldn’t start an online game. Check your connection and try again.')
      setCreating(false)
    }
  }

  return (
    <main className="home">
      <header className="home__marquee">
        <Wordmark />
      </header>

      <p className="home__tagline">Line ’em up. Light ’em up.</p>

      <div className="home__modes">
        <button
          type="button"
          className="mode mode--online"
          onClick={invite}
          disabled={!isOnlineConfigured || creating}
        >
          <span className="mode__icon" aria-hidden="true">
            ⚡
          </span>
          <span className="mode__label">{creating ? 'Starting…' : 'Invite a friend'}</span>
          <span className="mode__sub">
            {isOnlineConfigured ? 'Play live over a link or QR' : 'Online play unavailable'}
          </span>
        </button>

        <button
          type="button"
          className="mode mode--local"
          onClick={() => navigate('/play')}
        >
          <span className="mode__icon" aria-hidden="true">
            👥
          </span>
          <span className="mode__label">Pass &amp; play</span>
          <span className="mode__sub">Two players, one phone</span>
        </button>
      </div>

      {error && (
        <p className="home__error" role="alert">
          {error}
        </p>
      )}

      <Link to="/about" className="home__about">
        How to play →
      </Link>
    </main>
  )
}
