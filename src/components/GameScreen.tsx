import { useEffect, useRef, type ReactNode } from 'react'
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
  const { status, turn, mode, mySeat } = view
  const mine = (m: 'X' | 'O') => mode === 'online' && mySeat === m

  switch (status) {
    case 'waiting':
      return { text: 'Waiting for a second player…', tone: 'neutral' }
    case 'x_won':
      return {
        text: mode === 'online' ? (mine('X') ? 'You win! 🎉' : 'X wins the round') : 'X wins the round',
        tone: 'x',
      }
    case 'o_won':
      return {
        text: mode === 'online' ? (mine('O') ? 'You win! 🎉' : 'O wins the round') : 'O wins the round',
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
      return { text: `${turn}’s move`, tone: turn === 'X' ? 'x' : 'o' }
    }
  }
}

export function GameScreen({ view, actions, invite }: Props) {
  const prev = useRef(view.status)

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
      ? true
      : view.mySeat === 'X' || view.mySeat === 'O'
        ? view.mySeat === view.turn
        : false
  const msg = statusMessage(view)

  return (
    <main className="screen">
      <header className="screen__marquee">
        <Wordmark />
      </header>

      <Scoreboard scores={view.scores} turn={view.turn} status={view.status} round={view.round} />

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
      </div>

      {invite}

      <Link to="/" className="screen__home">
        ← Menu
      </Link>
    </main>
  )
}
