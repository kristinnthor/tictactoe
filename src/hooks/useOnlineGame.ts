import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getPlayerId } from '../lib/playerId'
import {
  createGame,
  fetchGame,
  joinGame,
  makeMove,
  rematchGame,
  subscribeGame,
  type GameRow,
  type Seat,
} from '../lib/onlineSession'
import type { GameActions, GameView } from '../lib/types'

export interface OnlineMeta {
  loading: boolean
  error: string | null
  mySeat: Seat | null
  opponentPresent: boolean
  inviteUrl: string | null
}

function rowToView(row: GameRow, mySeat: Seat | null): GameView {
  // The mark about to vanish belongs to the current mover once they hold 3.
  const queue = row.turn === 'X' ? row.x_cells : row.o_cells
  const vanishingCell =
    row.variant === 'advanced' && row.status === 'playing' && (queue?.length ?? 0) >= 3
      ? queue[0]
      : null
  return {
    mode: 'online',
    board: row.board,
    turn: row.turn,
    status: row.status,
    winningLine: row.winning_line,
    scores: { x: row.x_score, o: row.o_score, draws: row.draws },
    round: row.round,
    mySeat,
    opponentPresent: Boolean(row.x_player && row.o_player),
    variant: row.variant,
    vanishingCell,
  }
}

/** Create a fresh online session and return its id. */
export async function startOnlineGame(variant: 'classic' | 'advanced' = 'classic'): Promise<string> {
  return createGame(getPlayerId(), variant)
}

export function useOnlineGame(gameId: string): {
  view: GameView | null
  actions: GameActions
  meta: OnlineMeta
} {
  const [row, setRow] = useState<GameRow | null>(null)
  const [mySeat, setMySeat] = useState<Seat | null>(null)
  const [error, setError] = useState<string | null>(null)
  const playerId = useRef(getPlayerId())

  useEffect(() => {
    let active = true
    setRow(null)
    setError(null)

    ;(async () => {
      try {
        const existing = await fetchGame(gameId)
        if (!existing) {
          if (active) setError('online.notFound')
          return
        }
        const seat = await joinGame(gameId, playerId.current)
        const fresh = await fetchGame(gameId) // reflect the seat claim
        if (!active) return
        setMySeat(seat)
        setRow(fresh ?? existing)
      } catch {
        if (active) setError('online.joinError')
      }
    })()

    const unsub = subscribeGame(gameId, (next) => {
      if (active) setRow(next)
    })

    return () => {
      active = false
      unsub()
    }
  }, [gameId])

  const play = useCallback(
    (cell: number) => {
      makeMove(gameId, playerId.current, cell).catch(() => setError('online.joinError'))
    },
    [gameId],
  )

  const rematch = useCallback(() => {
    rematchGame(gameId).catch(() => setError('online.joinError'))
  }, [gameId])

  const view = useMemo(() => (row ? rowToView(row, mySeat) : null), [row, mySeat])

  const meta: OnlineMeta = {
    loading: !row && !error,
    error,
    mySeat,
    opponentPresent: Boolean(row?.x_player && row?.o_player),
    // BASE_URL ends with '/', so this covers both root and subpath deploys.
    inviteUrl:
      typeof window !== 'undefined'
        ? `${window.location.origin}${import.meta.env.BASE_URL}online/${gameId}`
        : null,
  }

  return { view, actions: { play, rematch }, meta }
}
