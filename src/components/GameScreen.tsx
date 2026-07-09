import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import './GameScreen.css'
import { Wordmark } from './Wordmark'
import { Scoreboard } from './Scoreboard'
import { Board } from './Board'
import { celebrate } from '../lib/celebrate'
import { useT, type TFunc } from '../lib/i18n'
import type { GameActions, GameView } from '../lib/types'

interface Props {
  view: GameView
  actions: GameActions
  /** Optional invite panel rendered under the board (online mode). */
  invite?: ReactNode
}

function statusMessage(view: GameView, t: TFunc): { text: string; tone: 'x' | 'o' | 'neutral' } {
  const { status, turn, mode, mySeat, names } = view
  const mine = (m: 'X' | 'O') => mode === 'online' && mySeat === m
  const nameOf = (m: 'X' | 'O') => (names ? names[m === 'X' ? 'x' : 'o'] : m)
  const toneOf = (m: 'X' | 'O') => (m === 'X' ? 'x' : 'o') as 'x' | 'o'

  switch (status) {
    case 'waiting':
      return { text: t('status.waiting'), tone: 'neutral' }
    case 'x_won':
      return {
        text:
          mode === 'online'
            ? mine('X')
              ? t('status.youWin')
              : t('status.wins', { name: nameOf('X') })
            : t('status.winsRound', { name: nameOf('X') }),
        tone: 'x',
      }
    case 'o_won':
      return {
        text:
          mode === 'online'
            ? mine('O')
              ? t('status.youWin')
              : t('status.wins', { name: nameOf('O') })
            : t('status.winsRound', { name: nameOf('O') }),
        tone: 'o',
      }
    case 'draw':
      return { text: t('status.draw'), tone: 'neutral' }
    default: {
      if (mode === 'online') {
        if (mySeat === 'spectator') return { text: t('status.toMove', { name: turn }), tone: toneOf(turn) }
        return mine(turn)
          ? { text: t('status.yourMove'), tone: toneOf(turn) }
          : { text: t('status.opponentMove'), tone: toneOf(turn) }
      }
      return { text: t('status.playerMove', { name: nameOf(turn) }), tone: toneOf(turn) }
    }
  }
}

export function GameScreen({ view, actions, invite }: Props) {
  const { t } = useT()
  const prev = useRef(view.status)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    if (prev.current !== view.status) {
      if (view.status === 'x_won') celebrate('X')
      if (view.status === 'o_won') celebrate('O')
      prev.current = view.status
    }
  }, [view.status])

  const decided = view.status === 'x_won' || view.status === 'o_won' || view.status === 'draw'
  const canPlay =
    view.mode === 'local'
      ? !view.inputLocked
      : view.mySeat === 'X' || view.mySeat === 'O'
        ? view.mySeat === view.turn
        : false
  const msg = statusMessage(view, t)
  const hasScores = view.scores.x + view.scores.o + view.scores.draws > 0

  return (
    <main className="screen">
      <header className="screen__marquee">
        <Wordmark />
      </header>

      <Scoreboard
        scores={view.scores}
        turn={view.turn}
        status={view.status}
        round={view.round}
        names={view.names}
      />

      <p className={`status status--${msg.tone}`} role="status" aria-live="polite">
        {msg.text}
      </p>

      {view.variant === 'advanced' && (
        <p className="screen__hint">{t('advanced.hint')}</p>
      )}

      <Board
        board={view.board}
        turn={view.turn}
        status={view.status}
        winningLine={view.winningLine}
        canPlay={canPlay}
        onPlay={actions.play}
        vanishingCell={view.vanishingCell}
      />

      <div className="screen__controls">
        {decided ? (
          <button type="button" className="btn btn--primary" onClick={actions.rematch}>
            {t('game.playAgain')}
          </button>
        ) : (
          view.mode === 'local' && (
            <button type="button" className="btn btn--ghost" onClick={actions.rematch}>
              {t('game.resetBoard')}
            </button>
          )
        )}

        {view.mode === 'local' &&
          actions.resetScores &&
          hasScores &&
          (confirmReset ? (
            <span className="screen__confirm">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  actions.resetScores?.()
                  setConfirmReset(false)
                }}
              >
                {t('game.resetScoresConfirm')}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setConfirmReset(false)}>
                {t('game.cancel')}
              </button>
            </span>
          ) : (
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmReset(true)}>
              {t('game.resetScores')}
            </button>
          ))}
      </div>

      {invite}

      <Link to="/" className="screen__home">
        {t('game.menu')}
      </Link>
    </main>
  )
}
