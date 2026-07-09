import './Board.css'
import type { Board as BoardT, GameStatus, Mark } from '../lib/types'

interface Props {
  board: BoardT
  turn: Mark
  status: GameStatus
  winningLine: number[] | null
  /** Whether this device may move right now. */
  canPlay: boolean
  onPlay: (cell: number) => void
}

function Glyph({ mark }: { mark: Mark }) {
  if (mark === 'X') {
    return (
      <svg className="glyph glyph--x" viewBox="0 0 100 100" aria-hidden="true">
        <line x1="24" y1="24" x2="76" y2="76" />
        <line x1="76" y1="24" x2="24" y2="76" />
      </svg>
    )
  }
  return (
    <svg className="glyph glyph--o" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="27" />
    </svg>
  )
}

export function Board({ board, turn, status, winningLine, canPlay, onPlay }: Props) {
  const decided = status !== 'playing' && status !== 'waiting'
  const win = winningLine ?? []

  return (
    <div
      className={`board board--turn-${turn.toLowerCase()} ${decided ? 'is-decided' : ''}`}
      role="grid"
      aria-label="Tic tac toe board"
    >
      {board.map((cell, i) => {
        const filled = cell !== ''
        const isWin = win.includes(i)
        const interactive = canPlay && !filled && status === 'playing'
        const row = Math.floor(i / 3) + 1
        const col = (i % 3) + 1
        return (
          <button
            key={i}
            type="button"
            className={`cell ${filled ? `cell--${cell.toLowerCase()}` : ''} ${
              isWin ? 'cell--win' : ''
            } ${decided && !isWin ? 'cell--dim' : ''}`}
            role="gridcell"
            aria-label={
              filled
                ? `Row ${row}, column ${col}: ${cell}`
                : `Row ${row}, column ${col}: empty${interactive ? `, place ${turn}` : ''}`
            }
            aria-disabled={!interactive}
            disabled={!interactive}
            onClick={() => interactive && onPlay(i)}
          >
            {filled ? (
              <span className="cell__mark">
                <Glyph mark={cell as Mark} />
              </span>
            ) : (
              interactive && (
                <span className={`cell__preview cell__preview--${turn.toLowerCase()}`} aria-hidden="true">
                  <Glyph mark={turn} />
                </span>
              )
            )}
          </button>
        )
      })}
      {win.length > 0 && <WinStrike line={win} />}
    </div>
  )
}

/** A neon sweep drawn across the three winning cells. */
function WinStrike({ line }: { line: number[] }) {
  // Cell centers in a 0..3 grid mapped to percentages.
  const center = (i: number) => ({
    x: ((i % 3) + 0.5) * (100 / 3),
    y: (Math.floor(i / 3) + 0.5) * (100 / 3),
  })
  const a = center(line[0])
  const b = center(line[2])
  return (
    <svg className="win-strike" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
    </svg>
  )
}
