// Computer opponent strategies, built on the pure rules engine.
import {
  WIN_LINES,
  applyMove,
  evaluate,
  evaluateVariant,
  findWinner,
  play,
  type Board,
  type GameState,
  type Mark,
} from './game'

export type Difficulty = 'easy' | 'medium' | 'impossible'

const other = (m: Mark): Mark => (m === 'X' ? 'O' : 'X')

function emptyCells(board: Board): number[] {
  const out: number[] = []
  for (let i = 0; i < 9; i++) if (board[i] === '') out.push(i)
  return out
}

function randomOf(cells: number[]): number {
  return cells[Math.floor(Math.random() * cells.length)]
}

/** A cell that immediately wins for `mark`, or null. */
function winningMove(board: Board, mark: Mark): number | null {
  for (const line of WIN_LINES) {
    const marks = line.map((i) => board[i])
    const empties = line.filter((i) => board[i] === '')
    if (empties.length === 1 && marks.filter((m) => m === mark).length === 2) {
      return empties[0]
    }
  }
  return null
}

function chooseEasy(board: Board): number {
  return randomOf(emptyCells(board))
}

function chooseMedium(board: Board, me: Mark): number {
  const win = winningMove(board, me)
  if (win !== null) return win
  const block = winningMove(board, other(me))
  if (block !== null) return block
  return randomOf(emptyCells(board))
}

/** Minimax value of a position for `me`, higher = better; depth favors quick wins. */
function minimax(board: Board, me: Mark, toMove: Mark, depth: number): number {
  const win = findWinner(board)
  if (win) return win.winner === me ? 10 - depth : depth - 10
  const empties = emptyCells(board)
  if (empties.length === 0) return 0

  const scores = empties.map((cell) => {
    const next = applyMove(board, cell, toMove)!
    return minimax(next, me, other(toMove), depth + 1)
  })
  return toMove === me ? Math.max(...scores) : Math.min(...scores)
}

export function chooseImpossible(board: Board, me: Mark): number {
  const empties = emptyCells(board)
  let best = empties[0]
  let bestScore = -Infinity
  for (const cell of empties) {
    const next = applyMove(board, cell, me)!
    const score = minimax(next, me, other(me), 1)
    if (score > bestScore) {
      bestScore = score
      best = cell
    }
  }
  return best
}

/** Pick the AI's move for the given difficulty. Assumes the game is still playing. */
export function chooseMove(board: Board, me: Mark, difficulty: Difficulty): number {
  if (evaluate(board).kind !== 'playing') throw new Error('game is not in play')
  switch (difficulty) {
    case 'easy':
      return chooseEasy(board)
    case 'medium':
      return chooseMedium(board, me)
    case 'impossible':
      return chooseImpossible(board, me)
  }
}

// ---------------------------------------------------------------------------
// Advanced (vanishing marks) opponent
// ---------------------------------------------------------------------------

const WIN = 1000
const MAX_DEPTH = 6 // plies of lookahead for the advanced Impossible AI

/** Static evaluation of a non-terminal board from `me`'s perspective. */
function heuristic(board: Board, me: Mark): number {
  const opp = other(me)
  let score = 0
  for (const line of WIN_LINES) {
    let mine = 0
    let theirs = 0
    for (const i of line) {
      if (board[i] === me) mine++
      else if (board[i] === opp) theirs++
    }
    if (theirs === 0) score += mine * mine
    if (mine === 0) score -= theirs * theirs
  }
  return score
}

/** Depth-limited minimax with alpha-beta over the advanced game state. */
function minimaxAdvanced(
  state: GameState,
  me: Mark,
  toMove: Mark,
  depth: number,
  alpha: number,
  beta: number,
): number {
  const win = findWinner(state.board)
  if (win) return win.winner === me ? WIN - depth : depth - WIN
  if (depth >= MAX_DEPTH) return heuristic(state.board, me)

  const empties = emptyCells(state.board)
  if (toMove === me) {
    let best = -Infinity
    for (const cell of empties) {
      const res = play(state, cell, toMove, 'advanced')!
      best = Math.max(best, minimaxAdvanced(res.state, me, other(toMove), depth + 1, alpha, beta))
      alpha = Math.max(alpha, best)
      if (beta <= alpha) break
    }
    return best
  } else {
    let best = Infinity
    for (const cell of empties) {
      const res = play(state, cell, toMove, 'advanced')!
      best = Math.min(best, minimaxAdvanced(res.state, me, other(toMove), depth + 1, alpha, beta))
      beta = Math.min(beta, best)
      if (beta <= alpha) break
    }
    return best
  }
}

function chooseImpossibleAdvanced(state: GameState, me: Mark): number {
  const empties = emptyCells(state.board)
  let best = empties[0]
  let bestScore = -Infinity
  for (const cell of empties) {
    const res = play(state, cell, me, 'advanced')!
    const score = minimaxAdvanced(res.state, me, other(me), 1, -Infinity, Infinity)
    if (score > bestScore) {
      bestScore = score
      best = cell
    }
  }
  return best
}

/** Pick the AI's move in the advanced variant. easy/medium read only the board. */
export function chooseMoveAdvanced(state: GameState, me: Mark, difficulty: Difficulty): number {
  if (evaluateVariant(state.board, 'advanced').kind !== 'playing') {
    throw new Error('game is not in play')
  }
  switch (difficulty) {
    case 'easy':
      return chooseEasy(state.board)
    case 'medium':
      return chooseMedium(state.board, me)
    case 'impossible':
      return chooseImpossibleAdvanced(state, me)
  }
}
