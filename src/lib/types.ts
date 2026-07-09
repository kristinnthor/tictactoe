import type { Board, Mark } from './game'

export type GameStatus = 'waiting' | 'playing' | 'x_won' | 'o_won' | 'draw'

/** The read-model both local and online play render from. */
export interface GameView {
  mode: 'local' | 'online'
  board: Board
  turn: Mark
  status: GameStatus
  winningLine: number[] | null
  scores: { x: number; o: number; draws: number }
  round: number
  /** Online only: which seat this device controls. */
  mySeat: Mark | 'spectator' | null
  /** Online only: is the opponent connected? */
  opponentPresent: boolean
}

/** Actions the view can invoke. */
export interface GameActions {
  play: (cell: number) => void
  rematch: () => void
}

export type { Board, Mark }
