import { describe, it, expect } from 'vitest'
import {
  sizeForPlayers,
  marksFor,
  boardSize,
  winLines,
  newState,
  play,
  findWinner,
  nextMark,
  emptyBoard,
  type Mark,
} from './game'

describe('board sizing', () => {
  it('grows the board with the player count', () => {
    expect(sizeForPlayers(2)).toBe(3)
    expect(sizeForPlayers(3)).toBe(4)
    expect(sizeForPlayers(4)).toBe(5)
  })
  it('picks the marks in turn order', () => {
    expect(marksFor(2)).toEqual(['X', 'O'])
    expect(marksFor(3)).toEqual(['X', 'O', 'Y'])
    expect(marksFor(4)).toEqual(['X', 'O', 'Y', 'Z'])
  })
  it('infers side length from the board', () => {
    expect(boardSize(emptyBoard(3))).toBe(3)
    expect(boardSize(emptyBoard(4))).toBe(4)
    expect(boardSize(emptyBoard(5))).toBe(5)
  })
})

describe('winLines', () => {
  it('generates only length-3 lines', () => {
    expect(winLines(3)).toHaveLength(8)
    for (const size of [3, 4, 5]) {
      for (const line of winLines(size)) expect(line).toHaveLength(3)
    }
  })
  it('4×4 has the expected count (3H+3V per row/col + diagonals)', () => {
    // rows: 4 rows × 2 windows = 8; cols: 8; ↘: 2×2=4; ↙: 2×2=4 → 24
    expect(winLines(4)).toHaveLength(24)
  })
})

describe('nextMark — turn cycling', () => {
  it('cycles through the marks in play and wraps around', () => {
    const three = marksFor(3)
    expect(nextMark('X', three)).toBe('O')
    expect(nextMark('O', three)).toBe('Y')
    expect(nextMark('Y', three)).toBe('X') // wrap, skips Z (not in play)
    const four = marksFor(4)
    expect(nextMark('Z', four)).toBe('X')
  })
})

describe('three-in-a-row on a 4×4 board', () => {
  it('detects a horizontal 3 anywhere on the row', () => {
    // Y wins with cells 5,6,7 (row 1, cols 1-3) on a 4×4 board.
    let s = newState(4)
    for (const c of [5, 6, 7]) s = play(s, c, 'Y', 'classic')!.state
    expect(findWinner(s.board)).toEqual({ winner: 'Y', line: [5, 6, 7] })
  })
  it('does not treat two-in-a-row as a win', () => {
    let s = newState(4)
    for (const c of [0, 1]) s = play(s, c, 'X', 'classic')!.state
    expect(findWinner(s.board)).toBeNull()
  })
})

describe('four-player game flow', () => {
  it('places four different marks and tracks per-mark queues', () => {
    const marks: Mark[] = marksFor(4)
    let s = newState(sizeForPlayers(4)) // 5×5
    const cells = [0, 1, 2, 3] // one per player, no win
    marks.forEach((m, i) => {
      s = play(s, cells[i], m, 'advanced')!.state
    })
    expect(s.board.slice(0, 4)).toEqual(['X', 'O', 'Y', 'Z'])
    expect(s.queues.Z).toEqual([3])
    expect(findWinner(s.board)).toBeNull()
  })
})
