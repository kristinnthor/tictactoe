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
import { boardSize, marksFor, type Mark } from '../lib/game'
import type { GameActions, GameStatus, GameView, MarkScores } from '../lib/types'

export interface OnlineMeta {
  loading: boolean
  error: string | null
  mySeat: Seat | null
  opponentPresent: boolean
  inviteUrl: string | null
}

const seatPlayer = (row: GameRow, m: Mark): string | null | undefined =>
  ({ X: row.x_player, O: row.o_player, Y: row.y_player, Z: row.z_player })[m]
const seatCells = (row: GameRow, m: Mark): number[] =>
  ({ X: row.x_cells, O: row.o_cells, Y: row.y_cells, Z: row.z_cells })[m] ?? []

function rowToView(row: GameRow, mySeat: Seat | null): GameView {
  const players = row.players ?? boardSize(row.board) - 1
  const marks = marksFor(players)

  const status: GameStatus = row.status.endsWith('_won')
    ? 'won'
    : (row.status as GameStatus)
  const winner: Mark | null = row.status.endsWith('_won')
    ? (row.status[0].toUpperCase() as Mark)
    : null

  const scores: MarkScores = {
    X: row.x_score,
    O: row.o_score,
    Y: row.y_score ?? 0,
    Z: row.z_score ?? 0,
  }

  // The mark about to vanish belongs to the current mover once they hold 3.
  const queue = seatCells(row, row.turn)
  const vanishingCell =
    row.variant === 'advanced' && status === 'playing' && queue.length >= 3 ? queue[0] : null

  return {
    mode: 'online',
    players,
    marks,
    board: row.board,
    turn: row.turn,
    status,
    winner,
    winningLine: row.winning_line,
    scores,
    draws: row.draws,
    round: row.round,
    mySeat,
    opponentPresent: marks.every((m) => Boolean(seatPlayer(row, m))),
    variant: row.variant,
    vanishingCell,
  }
}

/** Create a fresh online session and return its id. */
export async function startOnlineGame(
  variant: 'classic' | 'advanced' = 'classic',
  players = 2,
): Promise<string> {
  return createGame(getPlayerId(), variant, players)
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
    opponentPresent: view?.opponentPresent ?? false,
    // BASE_URL ends with '/', so this covers both root and subpath deploys.
    inviteUrl:
      typeof window !== 'undefined'
        ? `${window.location.origin}${import.meta.env.BASE_URL}online/${gameId}`
        : null,
  }

  return { view, actions: { play, rematch }, meta }
}
