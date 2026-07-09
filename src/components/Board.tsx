import { useEffect, useRef, useState } from 'react'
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
  /** Advanced only: the cell about to vanish on the current mover's next move. */
  vanishingCell?: number | null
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

export function Board({ board, turn, status, winningLine, canPlay, onPlay, vanishingCell }: Props) {
  const decided = status !== 'playing' && status !== 'waiting'
  const win = winningLine ?? []

  // Track marks that just disappeared so we can fade them out.
  const prev = useRef(board)
  const [fading, setFading] = useState<{ index: number; mark: Mark }[]>([])
  useEffect(() => {
    const gone: { index: number; mark: Mark }[] = []
    for (let i = 0; i < 9; i++) {
      if (prev.current[i] !== '' && board[i] === '') {
        gone.push({ index: i, mark: prev.current[i] as Mark })
      }
    }
    prev.current = board
    if (gone.length === 0) return
    setFading((f) => [...f, ...gone])
    const t = setTimeout(
      () => setFading((f) => f.filter((x) => !gone.some((g) => g.index === x.index))),
      500,
    )
    return () => clearTimeout(t)
  }, [board])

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
        const isVanishing = vanishingCell === i && filled
        const fade = fading.find((x) => x.index === i)
        const row = Math.floor(i / 3) + 1
        const col = (i % 3) + 1
        return (
          <button
            key={i}
            type="button"
            className={`cell ${filled ? `cell--${cell.toLowerCase()}` : ''} ${
              isWin ? 'cell--win' : ''
            } ${isVanishing ? 'cell--vanishing' : ''} ${decided && !isWin ? 'cell--dim' : ''}`}
            role="gridcell"
            aria-label={
              filled
                ? `Row ${row}, column ${col}: ${cell}${isVanishing ? ', vanishes next' : ''}`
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
              <>
                {fade && (
                  <span className="cell__vanish" aria-hidden="true">
                    <Glyph mark={fade.mark} />
                  </span>
                )}
                {interactive && (
                  <span className={`cell__preview cell__preview--${turn.toLowerCase()}`} aria-hidden="true">
                    <Glyph mark={turn} />
                  </span>
                )}
              </>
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
