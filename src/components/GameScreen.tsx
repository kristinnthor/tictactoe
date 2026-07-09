import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import './GameScreen.css'
import { Wordmark } from './Wordmark'
import { Scoreboard } from './Scoreboard'
import { Board } from './Board'
import { celebrate } from '../lib/celebrate'
import type { GameActions, GameView } from '../lib/types'

interface Props {
  view: GameView
  actions: GameActions
  /** Optional invite panel rendered under the board (online mode). */
  invite?: ReactNode
}

function statusMessage(view: GameView): { text: string; tone: 'x' | 'o' | 'neutral' } {
  const { status, turn, mode, mySeat, names } = view
  const mine = (m: 'X' | 'O') => mode === 'online' && mySeat === m
  const nameOf = (m: 'X' | 'O') => (names ? names[m === 'X' ? 'x' : 'o'] : m)

  switch (status) {
    case 'waiting':
      return { text: 'Waiting for a second player…', tone: 'neutral' }
    case 'x_won':
      return {
        text: mode === 'online' ? (mine('X') ? 'You win! 🎉' : `${nameOf('X')} wins`) : `${nameOf('X')} wins the round`,
        tone: 'x',
      }
    case 'o_won':
      return {
        text: mode === 'online' ? (mine('O') ? 'You win! 🎉' : `${nameOf('O')} wins`) : `${nameOf('O')} wins the round`,
        tone: 'o',
      }
    case 'draw':
      return { text: 'Cat’s game — it’s a draw', tone: 'neutral' }
    default: {
      if (mode === 'online') {
        if (mySeat === 'spectator') return { text: `${turn} to move`, tone: turn === 'X' ? 'x' : 'o' }
        return mine(turn)
          ? { text: 'Your move', tone: turn === 'X' ? 'x' : 'o' }
          : { text: 'Opponent’s move', tone: turn === 'X' ? 'x' : 'o' }
      }
      return { text: `${nameOf(turn)}’s move`, tone: turn === 'X' ? 'x' : 'o' }
    }
  }
}

export function GameScreen({ view, actions, invite }: Props) {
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
  const msg = statusMessage(view)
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

      <Board
        board={view.board}
        turn={view.turn}
        status={view.status}
        winningLine={view.winningLine}
        canPlay={canPlay}
        onPlay={actions.play}
      />

      <div className="screen__controls">
        {decided ? (
          <button type="button" className="btn btn--primary" onClick={actions.rematch}>
            Play again
          </button>
        ) : (
          view.mode === 'local' && (
            <button type="button" className="btn btn--ghost" onClick={actions.rematch}>
              Reset board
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
                Reset scores?
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
            </span>
          ) : (
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmReset(true)}>
              Reset scores
            </button>
          ))}
      </div>

      {invite}

      <Link to="/" className="screen__home">
        ← Menu
      </Link>
    </main>
  )
}
