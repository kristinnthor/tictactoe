import { describe, it, expect } from 'vitest'
import { applyMove, emptyBoard, evaluate, type Board, type Mark } from './game'
import { chooseImpossible, chooseMove } from './ai'

const b = (s: string): Board => s.split('').map((c) => (c === '.' ? '' : c)) as Board
const other = (m: Mark): Mark => (m === 'X' ? 'O' : 'X')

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
