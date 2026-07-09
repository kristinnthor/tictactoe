import type { Board, Mark, Variant } from './game'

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
  /** Display names for each seat; falls back to "Player X"/"Player O". */
  names?: { x: string; o: string }
  /** When true, the board is not interactive (e.g. the CPU is thinking). */
  inputLocked?: boolean
  /** Which variant is being played. */
  variant?: Variant
  /** Advanced only: the cell that will vanish on the current mover's next move. */
  vanishingCell?: number | null
}

/** Actions the view can invoke. */
export interface GameActions {
  play: (cell: number) => void
  rematch: () => void
  /** Offline modes only: clear the persisted scoreboard. */
  resetScores?: () => void
}

export type { Board, Mark, Variant }
