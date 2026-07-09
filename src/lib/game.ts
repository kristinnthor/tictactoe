// Pure tic-tac-toe rules engine. No React, no I/O — fully unit-testable.
// The same board/mark vocabulary is mirrored by the Supabase RPCs, so local
// play and online play share one mental model.

export type Mark = 'X' | 'O'
export type Cell = Mark | ''
export type Board = Cell[] // length 9, index 0..8 (row-major)

export type Outcome =
  | { kind: 'playing' }
  | { kind: 'win'; winner: Mark; line: number[] }
  | { kind: 'draw' }

export const WIN_LINES: readonly number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

export function emptyBoard(): Board {
  return ['', '', '', '', '', '', '', '', '']
}

/** Returns the winning mark + line if there is one, else null. */
export function findWinner(board: Board): { winner: Mark; line: number[] } | null {
  for (const line of WIN_LINES) {
    const [a, b, c] = line
    if (board[a] !== '' && board[a] === board[b] && board[b] === board[c]) {
      return { winner: board[a] as Mark, line: [...line] }
    }
  }
  return null
}

export function isFull(board: Board): boolean {
  return board.every((c) => c !== '')
}

export function evaluate(board: Board): Outcome {
  const win = findWinner(board)
  if (win) return { kind: 'win', winner: win.winner, line: win.line }
  if (isFull(board)) return { kind: 'draw' }
  return { kind: 'playing' }
}

export function nextTurn(turn: Mark): Mark {
  return turn === 'X' ? 'O' : 'X'
}

/**
 * Apply a move immutably. Returns the new board or null if the move is illegal
 * (out of range, cell taken, or game already decided).
 */
export function applyMove(board: Board, cell: number, mark: Mark): Board | null {
  if (cell < 0 || cell > 8) return null
  if (board[cell] !== '') return null
  if (evaluate(board).kind !== 'playing') return null
  const next = board.slice()
  next[cell] = mark
  return next
}

// ---------------------------------------------------------------------------
// Vanishing-marks variant
// ---------------------------------------------------------------------------

export type Variant = 'classic' | 'advanced'
export const MAX_MARKS = 3

/** Advanced-aware game state: the board plus each player's cells in placement
 *  order (oldest first). Classic play ignores the queues. */
export interface GameState {
  board: Board
  xCells: number[]
  oCells: number[]
}

export function newState(): GameState {
  return { board: emptyBoard(), xCells: [], oCells: [] }
}

/** Variant-aware evaluation: no draws exist in advanced (the board never fills). */
export function evaluateVariant(board: Board, variant: Variant): Outcome {
  const win = findWinner(board)
  if (win) return { kind: 'win', winner: win.winner, line: win.line }
  if (variant === 'classic' && isFull(board)) return { kind: 'draw' }
  return { kind: 'playing' }
}

/**
 * Apply a move immutably. Returns the next state and the cell that vanished
 * (advanced only), or null if the move is illegal.
 */
export function play(
  state: GameState,
  cell: number,
  mark: Mark,
  variant: Variant,
): { state: GameState; removed: number | null } | null {
  if (cell < 0 || cell > 8) return null
  if (state.board[cell] !== '') return null
  if (evaluateVariant(state.board, variant).kind !== 'playing') return null

  const board = state.board.slice()
  board[cell] = mark
  const queue = (mark === 'X' ? state.xCells : state.oCells).slice()
  queue.push(cell)

  let removed: number | null = null
  if (variant === 'advanced' && queue.length > MAX_MARKS) {
    removed = queue.shift() ?? null // oldest
    if (removed !== null) board[removed] = ''
  }

  const next: GameState =
    mark === 'X'
      ? { board, xCells: queue, oCells: state.oCells.slice() }
      : { board, xCells: state.xCells.slice(), oCells: queue }
  return { state: next, removed }
}

/** The cell that will vanish if `mark` plays now (advanced + already at the cap),
 *  else null. Drives the "about to vanish" UI cue. */
export function nextToVanish(state: GameState, mark: Mark, variant: Variant): number | null {
  if (variant !== 'advanced') return null
  const queue = mark === 'X' ? state.xCells : state.oCells
  return queue.length >= MAX_MARKS ? queue[0] : null
}
