import { supabase } from './supabase'
import type { Board, Mark, Variant } from './game'

export type Seat = Mark | 'spectator'

/** Raw status values stored in the DB (per-mark win states). */
export type DbStatus = 'waiting' | 'playing' | 'x_won' | 'o_won' | 'y_won' | 'z_won' | 'draw'

/** Shape of a row returned by ttt_get_game / realtime payloads. y/z fields are
 *  present once a game has 3–4 players. */
export interface GameRow {
  id: string
  board: Board
  turn: Mark
  status: DbStatus
  winning_line: number[] | null
  players?: number
  x_player: string | null
  o_player: string | null
  y_player?: string | null
  z_player?: string | null
  x_score: number
  o_score: number
  y_score?: number
  z_score?: number
  draws: number
  round: number
  variant: Variant
  x_cells: number[]
  o_cells: number[]
  y_cells?: number[]
  z_cells?: number[]
}

function client() {
  if (!supabase) throw new Error('Online play is not configured')
  return supabase
}

export async function createGame(
  playerId: string,
  variant: Variant = 'classic',
  players = 2,
): Promise<string> {
  const { data, error } = await client().rpc('ttt_create_game', {
    p_player: playerId,
    p_variant: variant,
    p_players: players,
  })
  if (error) throw error
  return data as string
}

export async function joinGame(gameId: string, playerId: string): Promise<Seat> {
  const { data, error } = await client().rpc('ttt_join_game', {
    p_game: gameId,
    p_player: playerId,
  })
  if (error) throw error
  return data as Seat
}

export async function fetchGame(gameId: string): Promise<GameRow | null> {
  const { data, error } = await client().rpc('ttt_get_game', { p_game: gameId })
  if (error) throw error
  return (data as GameRow) ?? null
}

export async function makeMove(gameId: string, playerId: string, cell: number): Promise<void> {
  const { error } = await client().rpc('ttt_make_move', {
    p_game: gameId,
    p_player: playerId,
    p_cell: cell,
  })
  // "not your turn" / "cell taken" races are benign — realtime will resync.
  if (error && !/turn|taken|not active/i.test(error.message)) throw error
}

export async function rematchGame(gameId: string): Promise<void> {
  const { error } = await client().rpc('ttt_rematch', { p_game: gameId })
  if (error) throw error
}

/** Subscribe to live updates for one game. Returns an unsubscribe function. */
export function subscribeGame(gameId: string, onChange: (row: GameRow) => void): () => void {
  const channel = client()
    .channel(`ttt:${gameId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'tictactoe', table: 'games', filter: `id=eq.${gameId}` },
      (payload) => onChange(payload.new as GameRow),
    )
    .subscribe()

  return () => {
    client().removeChannel(channel)
  }
}
