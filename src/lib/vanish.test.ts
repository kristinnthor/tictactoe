import { describe, it, expect } from 'vitest'
import {
  newState,
  play,
  nextToVanish,
  evaluateVariant,
  findWinner,
  type GameState,
} from './game'

/** Play a sequence of [mark, cell] moves in the given variant. */
function run(moves: Array<['X' | 'O', number]>, variant: 'classic' | 'advanced'): GameState {
  let state = newState()
  for (const [mark, cell] of moves) {
    const res = play(state, cell, mark, variant)
    if (!res) throw new Error(`illegal move ${mark}@${cell}`)
    state = res.state
  }
  return state
}

describe('play — placement and queues', () => {
  it('places a mark and records it in the player’s queue', () => {
    const res = play(newState(), 4, 'X', 'advanced')!
    expect(res.state.board[4]).toBe('X')
    expect(res.state.queues.X).toEqual([4])
    expect(res.removed).toBeNull()
  })

  it('rejects an occupied cell and an out-of-range cell', () => {
    const s = run([['X', 0]], 'advanced')
    expect(play(s, 0, 'O', 'advanced')).toBeNull()
    expect(play(s, 9, 'O', 'advanced')).toBeNull()
  })

  it('is immutable — the input state is untouched', () => {
    const start = newState()
    play(start, 0, 'X', 'advanced')
    expect(start.board[0]).toBe('')
    expect(start.queues.X).toEqual([])
  })
})

describe('advanced — vanishing the oldest mark', () => {
  it('removes the player’s oldest mark on their 4th placement and frees the cell', () => {
    // X: 0,1,5 (not a line); O: 8,6,3 (not a line) — no premature win.
    const s = run(
      [
        ['X', 0],
        ['O', 8],
        ['X', 1],
        ['O', 6],
        ['X', 5],
        ['O', 3],
      ],
      'advanced',
    )
    expect(s.queues.X).toEqual([0, 1, 5])
    const res = play(s, 4, 'X', 'advanced')! // X's 4th placement
    expect(res.removed).toBe(0)
    expect(res.state.board[0]).toBe('') // oldest freed
    expect(res.state.board[4]).toBe('X')
    expect(res.state.queues.X).toEqual([1, 5, 4])
  })

  it('only trims the moving player — the opponent’s marks are untouched', () => {
    // X: 0,1,5; O: 2,3,7 (neither forms a line).
    const s = run(
      [
        ['X', 0],
        ['O', 2],
        ['X', 1],
        ['O', 3],
        ['X', 5],
        ['O', 7],
      ],
      'advanced',
    )
    const res = play(s, 4, 'X', 'advanced')! // X's 4th -> removes X's oldest (0)
    expect(res.removed).toBe(0)
    expect(res.state.queues.O).toEqual([2, 3, 7]) // O untouched
  })

  it('detects a win formed on a vanishing move', () => {
    // X: 0,2,4 (no line); O: 1,3,5 (no line). X's 4th at 6 trims oldest (0),
    // leaving {2,4,6} — the anti-diagonal win.
    const s = run(
      [
        ['X', 0],
        ['O', 1],
        ['X', 2],
        ['O', 3],
        ['X', 4],
        ['O', 5],
      ],
      'advanced',
    )
    const res = play(s, 6, 'X', 'advanced')!
    expect(res.removed).toBe(0)
    expect(res.state.board[0]).toBe('')
    expect(findWinner(res.state.board)).toEqual({ winner: 'X', line: [2, 4, 6] })
  })
})

describe('nextToVanish', () => {
  it('returns null until the player holds MAX marks in advanced', () => {
    const s = run([['X', 0], ['O', 8], ['X', 1]], 'advanced')
    expect(nextToVanish(s, 'X', 'advanced')).toBeNull() // only 2 X marks
  })
  it('returns the oldest cell once the player is at the cap', () => {
    const s = run([['X', 0], ['O', 8], ['X', 1], ['O', 6], ['X', 5]], 'advanced')
    expect(nextToVanish(s, 'X', 'advanced')).toBe(0)
  })
  it('is always null in classic', () => {
    const s = run([['X', 0], ['O', 8], ['X', 1], ['O', 6], ['X', 5]], 'classic')
    expect(nextToVanish(s, 'X', 'classic')).toBeNull()
  })
})

describe('classic — unchanged behavior', () => {
  it('never trims and still yields a draw on a full board', () => {
    // X O X / X X O / O X O — full board, no winner.
    const s = run(
      [
        ['X', 0],
        ['O', 1],
        ['X', 2],
        ['O', 5],
        ['X', 3],
        ['O', 6],
        ['X', 4],
        ['O', 8],
        ['X', 7],
      ],
      'classic',
    )
    expect(s.queues.X.length).toBe(5) // no trimming in classic
    expect(evaluateVariant(s.board, 'classic')).toEqual({ kind: 'draw' })
  })
})
