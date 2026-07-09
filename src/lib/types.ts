import type { Board, Mark, Variant } from './game'

export type GameStatus = 'waiting' | 'playing' | 'won' | 'draw'

/** Per-mark win tallies. */
export type MarkScores = Record<Mark, number>

/** The read-model both local and online play render from. */
export interface GameView {
  mode: 'local' | 'online'
  /** 2, 3 or 4. */
  players: number
  /** The marks in play, in turn order. */
  marks: Mark[]
  board: Board
  turn: Mark
  status: GameStatus
  /** Set when status is 'won'. */
  winner: Mark | null
  winningLine: number[] | null
  scores: MarkScores
  draws: number
  round: number
  /** Online only: which seat this device controls. */
  mySeat: Mark | 'spectator' | null
  /** Online only: are all seats filled? */
  opponentPresent: boolean
  /** Display names per mark; falls back to "Player X" etc. */
  names?: Partial<Record<Mark, string>>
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
