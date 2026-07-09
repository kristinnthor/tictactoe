// Pure tic-tac-toe rules engine. No React, no I/O — fully unit-testable.
// Supports 2–4 players on square boards that grow with the player count
// (2→3×3, 3→4×4, 4→5×5). The win is always three-in-a-row. The same board/mark
// vocabulary is mirrored by the Supabase RPCs, so local and online play agree.

export type Mark = 'X' | 'O' | 'Y' | 'Z'
export type Cell = Mark | ''
export type Board = Cell[] // length size*size, row-major

/** Turn order. The first `players` of these are in play. */
export const MARKS: readonly Mark[] = ['X', 'O', 'Y', 'Z']
export const MAX_PLAYERS = 4
export const WIN_LEN = 3

export type Outcome =
  | { kind: 'playing' }
  | { kind: 'win'; winner: Mark; line: number[] }
  | { kind: 'draw' }

/** Board side length for a given player count: 2→3, 3→4, 4→5. */
export function sizeForPlayers(players: number): number {
  return players + 1
}

/** The marks in play for a given player count, in turn order. */
export function marksFor(players: number): Mark[] {
  return MARKS.slice(0, players)
}

/** Side length inferred from the (square) board. */
export function boardSize(board: Board): number {
  return Math.round(Math.sqrt(board.length))
}

// All straight length-3 lines for a size×size board, memoized by size.
const _lineCache = new Map<number, number[][]>()
export function winLines(size: number): number[][] {
  const cached = _lineCache.get(size)
  if (cached) return cached
  const idx = (r: number, c: number) => r * size + c
  const lines: number[][] = []
  const max = size - WIN_LEN
  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= max; c++) {
      lines.push([idx(r, c), idx(r, c + 1), idx(r, c + 2)]) // horizontal
    }
  }
  for (let c = 0; c < size; c++) {
    for (let r = 0; r <= max; r++) {
      lines.push([idx(r, c), idx(r + 1, c), idx(r + 2, c)]) // vertical
    }
  }
  for (let r = 0; r <= max; r++) {
    for (let c = 0; c <= max; c++) {
      lines.push([idx(r, c), idx(r + 1, c + 1), idx(r + 2, c + 2)]) // diagonal ↘
    }
  }
  for (let r = 0; r <= max; r++) {
    for (let c = WIN_LEN - 1; c < size; c++) {
      lines.push([idx(r, c), idx(r + 1, c - 1), idx(r + 2, c - 2)]) // diagonal ↙
    }
  }
  _lineCache.set(size, lines)
  return lines
}

/** The classic 3×3 win lines, kept for the 2-player computer opponent. */
export const WIN_LINES: readonly number[][] = winLines(3)

export function emptyBoard(size = 3): Board {
  return Array<Cell>(size * size).fill('')
}

/** Returns the winning mark + line if there is one, else null. */
export function findWinner(board: Board): { winner: Mark; line: number[] } | null {
  for (const line of winLines(boardSize(board))) {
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

/** The next mark to move, cycling through the marks in play. */
export function nextMark(current: Mark, marks: readonly Mark[]): Mark {
  const i = marks.indexOf(current)
  return marks[(i + 1) % marks.length]
}

/** 2-player convenience kept for the computer opponent. */
export function nextTurn(turn: Mark): Mark {
  return turn === 'X' ? 'O' : 'X'
}

/**
 * Apply a move immutably (board only). Returns the new board or null if the move
 * is illegal (out of range, cell taken, or game already decided).
 */
export function applyMove(board: Board, cell: number, mark: Mark): Board | null {
  if (cell < 0 || cell >= board.length) return null
  if (board[cell] !== '') return null
  if (evaluate(board).kind !== 'playing') return null
  const next = board.slice()
  next[cell] = mark
  return next
}

// ---------------------------------------------------------------------------
// Vanishing-marks variant + shared game state
// ---------------------------------------------------------------------------

export type Variant = 'classic' | 'advanced'
export const MAX_MARKS = 3

/** Board plus each player's cells in placement order (oldest first). Classic
 *  play ignores the queues. */
export interface GameState {
  board: Board
  queues: Record<Mark, number[]>
}

function emptyQueues(): Record<Mark, number[]> {
  return { X: [], O: [], Y: [], Z: [] }
}

export function newState(size = 3): GameState {
  return { board: emptyBoard(size), queues: emptyQueues() }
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
  if (cell < 0 || cell >= state.board.length) return null
  if (state.board[cell] !== '') return null
  if (evaluateVariant(state.board, variant).kind !== 'playing') return null

  const board = state.board.slice()
  board[cell] = mark
  const queue = state.queues[mark].slice()
  queue.push(cell)

  let removed: number | null = null
  if (variant === 'advanced' && queue.length > MAX_MARKS) {
    removed = queue.shift() ?? null // oldest
    if (removed !== null) board[removed] = ''
  }

  return { state: { board, queues: { ...state.queues, [mark]: queue } }, removed }
}

/** The cell that will vanish if `mark` plays now (advanced + already at the cap),
 *  else null. Drives the "about to vanish" UI cue. */
export function nextToVanish(state: GameState, mark: Mark, variant: Variant): number | null {
  if (variant !== 'advanced') return null
  const queue = state.queues[mark]
  return queue.length >= MAX_MARKS ? queue[0] : null
}
