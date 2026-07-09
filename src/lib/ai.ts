// Computer opponent strategies, built on the pure rules engine.
import { WIN_LINES, applyMove, evaluate, findWinner, type Board, type Mark } from './game'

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
