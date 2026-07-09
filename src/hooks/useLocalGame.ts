import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  evaluateVariant,
  newState,
  nextToVanish,
  nextTurn,
  play,
  type GameState,
  type Mark,
  type Variant,
} from '../lib/game'
import type { GameActions, GameStatus, GameView } from '../lib/types'
import { getScores, setScores, ZERO_SCORES, type Names, type Scores } from '../lib/prefs'

interface LocalState {
  game: GameState
  turn: Mark
  scores: Scores
  round: number
}

function statusOf(game: GameState, variant: Variant): GameStatus {
  const o = evaluateVariant(game.board, variant)
  if (o.kind === 'win') return o.winner === 'X' ? 'x_won' : 'o_won'
  if (o.kind === 'draw') return 'draw'
  return 'playing'
}

/** Pass-and-play controller: both players share one device. Scores persist. */
export function useLocalGame(
  names?: Names,
  variant: Variant = 'classic',
): { view: GameView; actions: GameActions } {
  const [state, setState] = useState<LocalState>(() => ({
    game: newState(),
    turn: 'X',
    scores: getScores('local', variant),
    round: 1,
  }))

  useEffect(() => {
    setScores('local', state.scores, variant)
  }, [state.scores, variant])

  const applyPlay = useCallback(
    (cell: number) => {
      setState((s) => {
        const res = play(s.game, cell, s.turn, variant)
        if (!res) return s
        const outcome = evaluateVariant(res.state.board, variant)
        const scores = { ...s.scores }
        if (outcome.kind === 'win') {
          if (outcome.winner === 'X') scores.x += 1
          else scores.o += 1
        } else if (outcome.kind === 'draw') {
          scores.draws += 1
        }
        return {
          ...s,
          game: res.state,
          turn: outcome.kind === 'playing' ? nextTurn(s.turn) : s.turn,
          scores,
        }
      })
    },
    [variant],
  )

  const rematch = useCallback(() => {
    setState((s) => ({
      ...s,
      game: newState(),
      turn: s.round % 2 === 1 ? 'O' : 'X', // alternate who starts
      round: s.round + 1,
    }))
  }, [])

  const resetScores = useCallback(() => {
    setState((s) => ({ ...s, scores: { ...ZERO_SCORES } }))
  }, [])

  const view = useMemo<GameView>(() => {
    const outcome = evaluateVariant(state.game.board, variant)
    const status = statusOf(state.game, variant)
    return {
      mode: 'local',
      board: state.game.board,
      turn: state.turn,
      status,
      winningLine: outcome.kind === 'win' ? outcome.line : null,
      scores: state.scores,
      round: state.round,
      mySeat: null,
      opponentPresent: true,
      names,
      variant,
      vanishingCell: status === 'playing' ? nextToVanish(state.game, state.turn, variant) : null,
    }
  }, [state, names, variant])

  return { view, actions: { play: applyPlay, rematch, resetScores } }
}
