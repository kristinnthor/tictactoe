import { Link, useParams } from 'react-router-dom'
import { GameScreen } from '../components/GameScreen'
import { InvitePanel } from '../components/InvitePanel'
import { useOnlineGame } from '../hooks/useOnlineGame'
import { useT } from '../lib/i18n'
import './OnlineGame.css'

export function OnlineGame() {
  const { gameId = '' } = useParams()
  const { t } = useT()
  const { view, actions, meta } = useOnlineGame(gameId)

  if (meta.error) {
    return (
      <main className="online-msg">
        <h1 className="online-msg__title">{t('online.notFoundTitle')}</h1>
        <p className="online-msg__body">{t(meta.error)}</p>
        <Link to="/" className="online-msg__cta">
          {t('online.startNew')}
        </Link>
      </main>
    )
  }

  if (!view || meta.loading) {
    return (
      <main className="online-msg">
        <div className="online-msg__loader" aria-hidden="true" />
        <p className="online-msg__body">{t('online.connecting')}</p>
      </main>
    )
  }

  const invite =
    meta.inviteUrl && view.status === 'waiting' && meta.mySeat !== 'spectator' ? (
      <InvitePanel
        inviteUrl={meta.inviteUrl}
        opponentPresent={meta.opponentPresent}
        players={view.players}
      />
    ) : meta.mySeat === 'spectator' ? (
      <p className="online-spectator" role="status">
        {t('online.spectator')}
      </p>
    ) : null

  return <GameScreen view={view} actions={actions} invite={invite} />
}
