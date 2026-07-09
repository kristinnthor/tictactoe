import { Link, useParams } from 'react-router-dom'
import { GameScreen } from '../components/GameScreen'
import { InvitePanel } from '../components/InvitePanel'
import { useOnlineGame } from '../hooks/useOnlineGame'
import './OnlineGame.css'

export function OnlineGame() {
  const { gameId = '' } = useParams()
  const { view, actions, meta } = useOnlineGame(gameId)

  if (meta.error) {
    return (
      <main className="online-msg">
        <h1 className="online-msg__title">Game not found</h1>
        <p className="online-msg__body">{meta.error}</p>
        <Link to="/" className="online-msg__cta">
          Start a new game →
        </Link>
      </main>
    )
  }

  if (!view || meta.loading) {
    return (
      <main className="online-msg">
        <div className="online-msg__loader" aria-hidden="true" />
        <p className="online-msg__body">Connecting to the session…</p>
      </main>
    )
  }

  const invite =
    meta.inviteUrl && view.status === 'waiting' && meta.mySeat !== 'spectator' ? (
      <InvitePanel inviteUrl={meta.inviteUrl} opponentPresent={meta.opponentPresent} />
    ) : meta.mySeat === 'spectator' ? (
      <p className="online-spectator" role="status">
        This game is full — you’re watching as a spectator.
      </p>
    ) : null

  return <GameScreen view={view} actions={actions} invite={invite} />
}
