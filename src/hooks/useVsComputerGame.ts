import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { applyMove, emptyBoard, evaluate, nextTurn, type Board, type Mark } from '../lib/game'
import { chooseMove, type Difficulty } from '../lib/ai'
import type { GameActions, GameStatus, GameView } from '../lib/types'
import { getScores, setScores, ZERO_SCORES, type Scores } from '../lib/prefs'

interface State {
  board: Board
  turn: Mark
  scores: Scores
  round: number
}

const other = (m: Mark): Mark => (m === 'X' ? 'O' : 'X')

function statusOf(board: Board): GameStatus {
  const o = evaluate(board)
  if (o.kind === 'win') return o.winner === 'X' ? 'x_won' : 'o_won'
  if (o.kind === 'draw') return 'draw'
  return 'playing'
}

function scoredAfter(scores: Scores, board: Board): Scores {
  const o = evaluate(board)
  if (o.kind === 'win') return { ...scores, [o.winner === 'X' ? 'x' : 'o']: scores[o.winner === 'X' ? 'x' : 'o'] + 1 }
  if (o.kind === 'draw') return { ...scores, draws: scores.draws + 1 }
  return scores
}

/** Single-player vs CPU. X always opens (CPU opens when it holds X). */
export function useVsComputerGame(
  difficulty: Difficulty,
  humanMark: Mark,
  humanName: string,
  opponentName = 'Computer',
): { view: GameView; actions: GameActions } {
  const aiMark = other(humanMark)
  const [state, setState] = useState<State>(() => ({
    board: emptyBoard(),
    turn: 'X',
    scores: getScores('cpu'),
    round: 1,
  }))
  const timer = useRef<number | null>(null)

  useEffect(() => {
    setScores('cpu', state.scores)
  }, [state.scores])

  const commit = (board: Board, prevTurn: Mark) =>
    setState((s) => {
      const outcome = evaluate(board)
      return {
        ...s,
        board,
        turn: outcome.kind === 'playing' ? nextTurn(prevTurn) : prevTurn,
        scores: scoredAfter(s.scores, board),
      }
    })

  const play = useCallback(
    (cell: number) => {
      setState((s) => {
        if (s.turn !== humanMark) return s
        const next = applyMove(s.board, cell, humanMark)
        if (!next) return s
        const outcome = evaluate(next)
        return {
          ...s,
          board: next,
          turn: outcome.kind === 'playing' ? aiMark : humanMark,
          scores: scoredAfter(s.scores, next),
        }
      })
    },
    [humanMark, aiMark],
  )

  // Drive the CPU whenever it's its turn.
  useEffect(() => {
    if (state.turn !== aiMark) return
    if (statusOf(state.board) !== 'playing') return
    timer.current = window.setTimeout(() => {
      const move = chooseMove(state.board, aiMark, difficulty)
      const next = applyMove(state.board, move, aiMark)
      if (next) commit(next, aiMark)
    }, 480)
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.board, state.turn, aiMark, difficulty])

  const rematch = useCallback(() => {
    setState((s) => ({
      ...s,
      board: emptyBoard(),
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
    const win = evaluate(state.board)
    return {
      mode: 'local',
      board: state.board,
      turn: state.turn,
      status: statusOf(state.board),
      winningLine: win.kind === 'win' ? win.line : null,
      scores: state.scores,
      round: state.round,
      mySeat: null,
      opponentPresent: true,
      names,
      inputLocked: state.turn === aiMark && statusOf(state.board) === 'playing',
    }
  }, [state, names, aiMark])

  return { view, actions: { play, rematch, resetScores } }
}
