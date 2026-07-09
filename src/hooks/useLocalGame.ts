import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  evaluateVariant,
  marksFor,
  newState,
  nextMark,
  nextToVanish,
  play,
  sizeForPlayers,
  type GameState,
  type Mark,
  type Variant,
} from '../lib/game'
import type { GameActions, GameStatus, GameView } from '../lib/types'
import { getScores, setScores, ZERO_TALLY, type Names, type Tally } from '../lib/prefs'

interface LocalState {
  game: GameState
  turn: Mark
  scores: Tally
  round: number
}

function statusOf(game: GameState, variant: Variant): { status: GameStatus; winner: Mark | null } {
  const o = evaluateVariant(game.board, variant)
  if (o.kind === 'win') return { status: 'won', winner: o.winner }
  if (o.kind === 'draw') return { status: 'draw', winner: null }
  return { status: 'playing', winner: null }
}

/** Pass-and-play controller for 2–4 players on one device. Scores persist. */
export function useLocalGame(
  players: number,
  names?: Names,
  variant: Variant = 'classic',
): { view: GameView; actions: GameActions } {
  const marks = useMemo(() => marksFor(players), [players])
  const size = sizeForPlayers(players)

  const [state, setState] = useState<LocalState>(() => ({
    game: newState(size),
    turn: 'X',
    scores: getScores('local', players, variant),
    round: 1,
  }))

  useEffect(() => {
    setScores('local', players, variant, state.scores)
  }, [state.scores, players, variant])

  const applyPlay = useCallback(
    (cell: number) => {
      setState((s) => {
        const res = play(s.game, cell, s.turn, variant)
        if (!res) return s
        const outcome = evaluateVariant(res.state.board, variant)
        const scores = { ...s.scores }
        if (outcome.kind === 'win') scores[outcome.winner] += 1
        else if (outcome.kind === 'draw') scores.draws += 1
        return {
          ...s,
          game: res.state,
          turn: outcome.kind === 'playing' ? nextMark(s.turn, marks) : s.turn,
          scores,
        }
      })
    },
    [variant, marks],
  )

  const rematch = useCallback(() => {
    setState((s) => ({
      ...s,
      game: newState(size),
      turn: marks[s.round % marks.length], // rotate who starts
      round: s.round + 1,
    }))
  }, [size, marks])

  const resetScores = useCallback(() => {
    setState((s) => ({ ...s, scores: { ...ZERO_TALLY } }))
  }, [])

  const view = useMemo<GameView>(() => {
    const outcome = evaluateVariant(state.game.board, variant)
    const { status, winner } = statusOf(state.game, variant)
    return {
      mode: 'local',
      players,
      marks,
      board: state.game.board,
      turn: state.turn,
      status,
      winner,
      winningLine: outcome.kind === 'win' ? outcome.line : null,
      scores: state.scores,
      draws: state.scores.draws,
      round: state.round,
      mySeat: null,
      opponentPresent: true,
      names,
      variant,
      vanishingCell: status === 'playing' ? nextToVanish(state.game, state.turn, variant) : null,
    }
  }, [state, names, variant, players, marks])

  return { view, actions: { play: applyPlay, rematch, resetScores } }
}
