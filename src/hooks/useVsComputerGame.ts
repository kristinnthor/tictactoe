import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
import { chooseMove, chooseMoveAdvanced, type Difficulty } from '../lib/ai'
import type { GameActions, GameStatus, GameView } from '../lib/types'
import { getScores, setScores, ZERO_SCORES, type Scores } from '../lib/prefs'

interface State {
  game: GameState
  turn: Mark
  scores: Scores
  round: number
}

const other = (m: Mark): Mark => (m === 'X' ? 'O' : 'X')

function statusOf(game: GameState, variant: Variant): GameStatus {
  const o = evaluateVariant(game.board, variant)
  if (o.kind === 'win') return o.winner === 'X' ? 'x_won' : 'o_won'
  if (o.kind === 'draw') return 'draw'
  return 'playing'
}

/** Single-player vs CPU. X always opens (CPU opens when it holds X). */
export function useVsComputerGame(
  difficulty: Difficulty,
  humanMark: Mark,
  humanName: string,
  opponentName = 'Computer',
  variant: Variant = 'classic',
): { view: GameView; actions: GameActions } {
  const aiMark = other(humanMark)
  const [state, setState] = useState<State>(() => ({
    game: newState(),
    turn: 'X',
    scores: getScores('cpu', variant),
    round: 1,
  }))
  const timer = useRef<number | null>(null)

  useEffect(() => {
    setScores('cpu', state.scores, variant)
  }, [state.scores, variant])

  const applyMoveFor = (mover: Mark) => (cell: number) =>
    setState((s) => {
      if (s.turn !== mover) return s
      const res = play(s.game, cell, mover, variant)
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
        turn: outcome.kind === 'playing' ? nextTurn(mover) : mover,
        scores,
      }
    })

  const play_ = useCallback(applyMoveFor(humanMark), [humanMark, variant])

  // Drive the CPU whenever it's its turn.
  useEffect(() => {
    if (state.turn !== aiMark) return
    if (statusOf(state.game, variant) !== 'playing') return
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
      game: newState(),
      turn: s.round % 2 === 1 ? 'O' : 'X',
      round: s.round + 1,
    }))
  }, [])

  const resetScores = useCallback(() => {
    setState((s) => ({ ...s, scores: { ...ZERO_SCORES } }))
  }, [])

  const names = useMemo(
    () => ({
      x: humanMark === 'X' ? humanName : opponentName,
      o: humanMark === 'O' ? humanName : opponentName,
    }),
    [humanMark, humanName, opponentName],
  )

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
      inputLocked: state.turn === aiMark && status === 'playing',
      variant,
      vanishingCell: status === 'playing' ? nextToVanish(state.game, state.turn, variant) : null,
    }
  }, [state, names, aiMark, variant])

  return { view, actions: { play: play_, rematch, resetScores } }
}
