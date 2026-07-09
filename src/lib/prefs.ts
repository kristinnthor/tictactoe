// Local persistence for names and offline scoreboards (survives restarts).

export interface Names {
  x: string
  o: string
}
export interface Scores {
  x: number
  o: number
  draws: number
}

export const DEFAULT_NAMES: Names = { x: 'Player X', o: 'Player O' }
export const ZERO_SCORES: Scores = { x: 0, o: 0, draws: 0 }

const NAMES_KEY = 'ttt.names'
const scoresKey = (mode: 'local' | 'cpu') => `ttt.scores.${mode}`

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

export const getScores = (mode: 'local' | 'cpu'): Scores => read(scoresKey(mode), ZERO_SCORES)
export const setScores = (mode: 'local' | 'cpu', s: Scores): void => write(scoresKey(mode), s)
