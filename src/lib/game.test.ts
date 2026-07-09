import { describe, it, expect } from 'vitest'
import {
  emptyBoard,
  findWinner,
  isFull,
  evaluate,
  nextTurn,
  applyMove,
  type Board,
} from './game'

const b = (s: string): Board => s.split('').map((c) => (c === '.' ? '' : c)) as Board

describe('findWinner', () => {
  it('detects a row win', () => {
    expect(findWinner(b('XXX' + '.O.' + 'O..'))).toEqual({ winner: 'X', line: [0, 1, 2] })
  })
  it('detects a column win', () => {
    expect(findWinner(b('O.X' + 'O.X' + '.OX'))).toEqual({ winner: 'X', line: [2, 5, 8] })
  })
  it('detects a diagonal win', () => {
    expect(findWinner(b('X.O' + '.X.' + 'O.X'))).toEqual({ winner: 'X', line: [0, 4, 8] })
  })
  it('detects the anti-diagonal', () => {
    expect(findWinner(b('..O' + '.O.' + 'OXX'))).toEqual({ winner: 'O', line: [2, 4, 6] })
  })
  it('returns null when there is no winner', () => {
    expect(findWinner(b('XOX' + 'XOO' + '.X.'))).toBeNull()
  })
})

describe('isFull / evaluate', () => {
  it('reports a draw on a full board with no winner', () => {
    const board = b('XOX' + 'XXO' + 'OXO')
    expect(isFull(board)).toBe(true)
    expect(evaluate(board)).toEqual({ kind: 'draw' })
  })
  it('reports playing on an open board', () => {
    expect(evaluate(b('X....O...'))).toEqual({ kind: 'playing' })
  })
  it('reports a win with the winning line', () => {
    expect(evaluate(b('XXX......'))).toEqual({ kind: 'win', winner: 'X', line: [0, 1, 2] })
  })
})

describe('nextTurn', () => {
  it('alternates marks', () => {
    expect(nextTurn('X')).toBe('O')
    expect(nextTurn('O')).toBe('X')
  })
})

describe('applyMove', () => {
  it('places a mark immutably', () => {
    const start = emptyBoard()
    const next = applyMove(start, 4, 'X')
    expect(next?.[4]).toBe('X')
    expect(start[4]).toBe('') // original untouched
  })
  it('rejects an out-of-range cell', () => {
    expect(applyMove(emptyBoard(), 9, 'X')).toBeNull()
    expect(applyMove(emptyBoard(), -1, 'X')).toBeNull()
  })
  it('rejects a taken cell', () => {
    expect(applyMove(b('X........'), 0, 'O')).toBeNull()
  })
  it('rejects a move after the game is decided', () => {
    expect(applyMove(b('XXX......'), 5, 'O')).toBeNull()
  })
})
