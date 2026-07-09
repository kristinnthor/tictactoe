import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import './GameScreen.css'
import { Wordmark } from './Wordmark'
import { Scoreboard } from './Scoreboard'
import { Board } from './Board'
import { celebrate } from '../lib/celebrate'
import { useT, type TFunc } from '../lib/i18n'
import type { GameActions, GameView, Mark } from '../lib/types'

interface Props {
  view: GameView
  actions: GameActions
  /** Optional invite panel rendered under the board (online mode). */
  invite?: ReactNode
}

type Tone = 'x' | 'o' | 'y' | 'z' | 'neutral'

function statusMessage(view: GameView, t: TFunc): { text: string; tone: Tone } {
  const { status, turn, mode, mySeat, names, winner } = view
  const tone = (m: Mark): Tone => m.toLowerCase() as Tone
  const nameOf = (m: Mark) => names?.[m] ?? m
  const mine = (m: Mark) => mode === 'online' && mySeat === m

  switch (status) {
    case 'waiting':
      return { text: t(view.players > 2 ? 'status.waitingMulti' : 'status.waiting'), tone: 'neutral' }
    case 'won': {
      const w = winner ?? turn
      const text =
        mode === 'online'
          ? mine(w)
            ? t('status.youWin')
            : t('status.wins', { name: nameOf(w) })
          : t('status.winsRound', { name: nameOf(w) })
      return { text, tone: tone(w) }
    }
    case 'draw':
      return { text: t('status.draw'), tone: 'neutral' }
    default: {
      if (mode === 'online') {
        if (mySeat === 'spectator')
          return { text: t('status.toMove', { name: nameOf(turn) }), tone: tone(turn) }
        return mine(turn)
          ? { text: t('status.yourMove'), tone: tone(turn) }
          : { text: t('status.opponentMove'), tone: tone(turn) }
      }
      return { text: t('status.playerMove', { name: nameOf(turn) }), tone: tone(turn) }
    }
  }
}

export function GameScreen({ view, actions, invite }: Props) {
  const { t } = useT()
  const prev = useRef(view.status)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    if (prev.current !== view.status) {
      if (view.status === 'won' && view.winner) celebrate(view.winner)
      prev.current = view.status
    }
  }, [view.status, view.winner])

  const decided = view.status === 'won' || view.status === 'draw'
  const canPlay =
    view.mode === 'local'
      ? !view.inputLocked
      : view.mySeat && view.mySeat !== 'spectator'
        ? view.mySeat === view.turn
        : false
  const msg = statusMessage(view, t)
  const hasScores = view.marks.reduce((a, m) => a + view.scores[m], 0) + view.draws > 0

  return (
    <main className="screen">
      <header className="screen__marquee">
        <Wordmark />
      </header>

      <Scoreboard
        marks={view.marks}
        scores={view.scores}
        draws={view.draws}
        turn={view.turn}
        status={view.status}
        round={view.round}
        names={view.names}
      />

      <p className={`status status--${msg.tone}`} role="status" aria-live="polite">
        {msg.text}
      </p>

      {view.variant === 'advanced' && <p className="screen__hint">{t('advanced.hint')}</p>}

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
