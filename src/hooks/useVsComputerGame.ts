import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  evaluateVariant,
  marksFor,
  newState,
  nextToVanish,
  nextTurn,
  play,
  type GameState,
  type Mark,
  type Variant,
} from '../lib/game'
import { chooseMove, chooseMoveAdvanced, type Difficulty } from '../lib/ai'
import type { GameActions, GameStatus, GameView } from '../lib/types'
import { getScores, setScores, ZERO_TALLY, type Tally } from '../lib/prefs'

interface State {
  game: GameState
  turn: Mark
  scores: Tally
  round: number
}

const other = (m: Mark): Mark => (m === 'X' ? 'O' : 'X')

function statusOf(game: GameState, variant: Variant): { status: GameStatus; winner: Mark | null } {
  const o = evaluateVariant(game.board, variant)
  if (o.kind === 'win') return { status: 'won', winner: o.winner }
  if (o.kind === 'draw') return { status: 'draw', winner: null }
  return { status: 'playing', winner: null }
}

function scoredAfter(scores: Tally, game: GameState, variant: Variant): Tally {
  const o = evaluateVariant(game.board, variant)
  if (o.kind === 'win') return { ...scores, [o.winner]: scores[o.winner] + 1 }
  if (o.kind === 'draw') return { ...scores, draws: scores.draws + 1 }
  return scores
}

/** Single-player vs CPU (always 2 players). X always opens. */
export function useVsComputerGame(
  difficulty: Difficulty,
  humanMark: Mark,
  humanName: string,
  opponentName = 'Computer',
  variant: Variant = 'classic',
): { view: GameView; actions: GameActions } {
  const aiMark = other(humanMark)
  const marks = useMemo(() => marksFor(2), [])
  const [state, setState] = useState<State>(() => ({
    game: newState(3),
    turn: 'X',
    scores: getScores('cpu', 2, variant),
    round: 1,
  }))
  const timer = useRef<number | null>(null)

  useEffect(() => {
    setScores('cpu', 2, variant, state.scores)
  }, [state.scores, variant])

  const applyMoveFor = (mover: Mark) => (cell: number) =>
    setState((s) => {
      if (s.turn !== mover) return s
      const res = play(s.game, cell, mover, variant)
      if (!res) return s
      const outcome = evaluateVariant(res.state.board, variant)
      return {
        ...s,
        game: res.state,
        turn: outcome.kind === 'playing' ? nextTurn(mover) : mover,
        scores: scoredAfter(s.scores, res.state, variant),
      }
    })

  const play_ = useCallback(applyMoveFor(humanMark), [humanMark, variant])

  // Drive the CPU whenever it's its turn.
  useEffect(() => {
    if (state.turn !== aiMark) return
    if (statusOf(state.game, variant).status !== 'playing') return
    timer.current = window.setTimeout(() => {
      const move =
        variant === 'advanced'
          ? chooseMoveAdvanced(state.game, aiMark, difficulty)
          : chooseMove(state.game.board, aiMark, difficulty)
      applyMoveFor(aiMark)(move)
    }, 480)
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.game, state.turn, aiMark, difficulty, variant])

  const rematch = useCallback(() => {
    setState((s) => ({
      ...s,
      game: newState(3),
      turn: s.round % 2 === 1 ? 'O' : 'X',
      round: s.round + 1,
    }))
  }, [])

  const resetScores = useCallback(() => {
    setState((s) => ({ ...s, scores: { ...ZERO_TALLY } }))
  }, [])

  const names = useMemo<Partial<Record<Mark, string>>>(
    () => ({
      X: humanMark === 'X' ? humanName : opponentName,
      O: humanMark === 'O' ? humanName : opponentName,
    }),
    [humanMark, humanName, opponentName],
  )

  const view = useMemo<GameView>(() => {
    const outcome = evaluateVariant(state.game.board, variant)
    const { status, winner } = statusOf(state.game, variant)
    return {
      mode: 'local',
      players: 2,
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
      inputLocked: state.turn === aiMark && status === 'playing',
      variant,
      vanishingCell: status === 'playing' ? nextToVanish(state.game, state.turn, variant) : null,
    }
  }, [state, names, aiMark, variant, marks])

  return { view, actions: { play: play_, rematch, resetScores } }
}
