// Local persistence for names and offline scoreboards (survives restarts).
import type { Mark, Variant } from './game'

export type Names = Record<Mark, string>
/** Per-mark wins plus draws. */
export interface Tally {
  X: number
  O: number
  Y: number
  Z: number
  draws: number
}

export const DEFAULT_NAMES: Names = {
  X: 'Player X',
  O: 'Player O',
  Y: 'Player Y',
  Z: 'Player Z',
}
export const ZERO_TALLY: Tally = { X: 0, O: 0, Y: 0, Z: 0, draws: 0 }

const NAMES_KEY = 'ttt.names'
// Keyed by mode, player count and variant so tallies never mix.
const scoresKey = (mode: 'local' | 'cpu', players: number, variant: Variant) =>
  `ttt.scores.${mode}.${players}p${variant === 'advanced' ? '.adv' : ''}`

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or unavailable — non-fatal */
  }
}

export const getNames = (): Names => read(NAMES_KEY, DEFAULT_NAMES)
export const setNames = (n: Names): void => write(NAMES_KEY, n)

export const getScores = (mode: 'local' | 'cpu', players: number, variant: Variant): Tally =>
  read(scoresKey(mode, players, variant), ZERO_TALLY)
export const setScores = (
  mode: 'local' | 'cpu',
  players: number,
  variant: Variant,
  s: Tally,
): void => write(scoresKey(mode, players, variant), s)
