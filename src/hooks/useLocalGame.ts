import { useCallback, useEffect, useMemo, useState } from 'react'
import { applyMove, emptyBoard, evaluate, nextTurn } from '../lib/game'
import type { Board, Mark } from '../lib/game'
import type { GameActions, GameStatus, GameView } from '../lib/types'
import { getScores, setScores, ZERO_SCORES, type Names, type Scores } from '../lib/prefs'

interface LocalState {
  board: Board
  turn: Mark
  scores: Scores
  round: number
}

function statusOf(board: Board): GameStatus {
  const o = evaluate(board)
  if (o.kind === 'win') return o.winner === 'X' ? 'x_won' : 'o_won'
  if (o.kind === 'draw') return 'draw'
  return 'playing'
}

/** Pass-and-play controller: both players share one device. Scores persist. */
export function useLocalGame(names?: Names): { view: GameView; actions: GameActions } {
  const [state, setState] = useState<LocalState>(() => ({
    board: emptyBoard(),
    turn: 'X',
    scores: getScores('local'),
    round: 1,
  }))

  useEffect(() => {
    setScores('local', state.scores)
  }, [state.scores])

  const play = useCallback((cell: number) => {
    setState((s) => {
      const next = applyMove(s.board, cell, s.turn)
      if (!next) return s
      const outcome = evaluate(next)
      const scores = { ...s.scores }
      if (outcome.kind === 'win') {
        if (outcome.winner === 'X') scores.x += 1
        else scores.o += 1
      } else if (outcome.kind === 'draw') {
        scores.draws += 1
      }
      return {
        ...s,
        board: next,
        turn: outcome.kind === 'playing' ? nextTurn(s.turn) : s.turn,
        scores,
      }
    })
  }, [])

  const rematch = useCallback(() => {
    setState((s) => ({
      ...s,
      board: emptyBoard(),
      turn: s.round % 2 === 1 ? 'O' : 'X', // alternate who starts
      round: s.round + 1,
    }))
  }, [])

  const resetScores = useCallback(() => {
    setState((s) => ({ ...s, scores: { ...ZERO_SCORES } }))
  }, [])

  const view = useMemo<GameView>(() => {
    const status = statusOf(state.board)
    const win = evaluate(state.board)
    return {
      mode: 'local',
      board: state.board,
      turn: state.turn,
      status,
      winningLine: win.kind === 'win' ? win.line : null,
      scores: state.scores,
      round: state.round,
      mySeat: null,
      opponentPresent: true,
      names,
    }
  }, [state, names])

  return { view, actions: { play, rematch, resetScores } }
}
