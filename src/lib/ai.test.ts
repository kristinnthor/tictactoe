import { describe, it, expect } from 'vitest'
import { applyMove, emptyBoard, evaluate, newState, play, type Board, type GameState, type Mark } from './game'
import { chooseImpossible, chooseMove, chooseMoveAdvanced } from './ai'

const b = (s: string): Board => s.split('').map((c) => (c === '.' ? '' : c)) as Board
const other = (m: Mark): Mark => (m === 'X' ? 'O' : 'X')

const runAdvanced = (moves: Array<[Mark, number]>): GameState => {
  let state = newState()
  for (const [mark, cell] of moves) state = play(state, cell, mark, 'advanced')!.state
  return state
}

describe('medium strategy', () => {
  it('takes an immediate winning move', () => {
    // X at 0,1 — winning cell is 2
    expect(chooseMove(b('XX.......'), 'X', 'medium')).toBe(2)
  })
  it('blocks the opponent’s winning move', () => {
    // O threatens 0,1 -> must block 2; X has no immediate win
    expect(chooseMove(b('OO..X....'), 'X', 'medium')).toBe(2)
  })
})

describe('impossible strategy', () => {
  it('takes the win over a block when both exist', () => {
    // X can win at 2 (row 0). Choose the win.
    expect(chooseImpossible(b('XX.OO....'), 'X')).toBe(2)
  })

  it('never loses as either mark against exhaustive opponent play', () => {
    // Walk every possible game; the AI plays "impossible", the opponent tries
    // every legal reply. Assert the AI is never the loser.
    const play = (board: Board, toMove: Mark, ai: Mark) => {
      const outcome = evaluate(board)
      if (outcome.kind === 'win') {
        expect(outcome.winner).not.toBe(other(ai)) // AI must never lose
        return
      }
      if (outcome.kind === 'draw') return

      if (toMove === ai) {
        const move = chooseImpossible(board, ai)
        play(applyMove(board, move, ai)!, other(ai), ai)
      } else {
        for (let cell = 0; cell < 9; cell++) {
          if (board[cell] === '') play(applyMove(board, cell, toMove)!, other(toMove), ai)
        }
      }
    }

    play(emptyBoard(), 'X', 'X') // AI opens as X
    play(emptyBoard(), 'X', 'O') // AI is O, opponent opens
  })
})

describe('advanced (vanishing) impossible strategy', () => {
  it('takes an immediate winning move', () => {
    // X: 0,1 (2 marks) — playing 2 completes the top row, no vanish.
    const s = runAdvanced([['X', 0], ['O', 5], ['X', 1], ['O', 6]])
    expect(chooseMoveAdvanced(s, 'X', 'impossible')).toBe(2)
  })

  it('blocks the opponent’s immediate winning move', () => {
    // O threatens 0,1 -> 2. X must block at 2.
    const s = runAdvanced([['X', 4], ['O', 0], ['X', 8], ['O', 1]])
    expect(chooseMoveAdvanced(s, 'X', 'impossible')).toBe(2)
  })

  it('always returns a legal (empty) cell', () => {
    const s = runAdvanced([['X', 0], ['O', 4], ['X', 8], ['O', 2]])
    const move = chooseMoveAdvanced(s, 'X', 'impossible')
    expect(s.board[move]).toBe('')
  })
})
