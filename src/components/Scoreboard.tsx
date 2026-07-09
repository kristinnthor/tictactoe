import './Scoreboard.css'
import { useT } from '../lib/i18n'
import type { GameStatus, Mark } from '../lib/types'

interface Props {
  scores: { x: number; o: number; draws: number }
  turn: Mark
  status: GameStatus
  round: number
  names?: { x: string; o: string }
}

/** Keep long names from breaking the compact LED layout. */
function short(name: string, fallback: string): string {
  if (!name) return fallback
  return name.length > 10 ? `${name.slice(0, 9)}…` : name
}

/** A single seven-segment readout with a dim "ghost 88" behind the live value. */
function Led({ value, tone }: { value: number; tone: 'x' | 'o' }) {
  const text = String(Math.min(value, 99)).padStart(2, '0')
  return (
    <span className={`led led--${tone}`}>
      <span className="led__ghost" aria-hidden="true">
        88
      </span>
      {/* keyed so React remounts and the roll animation replays on score change */}
      <span className="led__value" key={value}>
        {text}
      </span>
    </span>
  )
}

export function Scoreboard({ scores, turn, status, round, names }: Props) {
  const { t } = useT()
  const live = status === 'playing'
  // Seven-segment displays can only render a subset of letters, so keep the
  // readout to segment-safe words; the Bungee status line carries the result.
  const readout =
    status === 'draw'
      ? t('led.tied')
      : status === 'waiting'
        ? t('led.standby')
        : status === 'x_won' || status === 'o_won'
          ? t('led.roundDone')
          : t('led.round', { n: round })

  return (
    <div className="scoreboard" role="group" aria-label="Scoreboard">
      <div className="scoreboard__screen">
        <div className={`side side--x ${live && turn === 'X' ? 'is-active' : ''}`}>
          <span className="side__tag">{names ? short(names.x, 'X') : 'P1 · X'}</span>
          <Led value={scores.x} tone="x" />
        </div>

        <div className="scoreboard__center">
          <span className="scoreboard__vs">VS</span>
          <span className="scoreboard__readout" aria-live="polite">
            {readout}
          </span>
          <span className="scoreboard__draws">
            {t(scores.draws === 1 ? 'game.draws.one' : 'game.draws', { n: scores.draws })}
          </span>
        </div>

        <div className={`side side--o ${live && turn === 'O' ? 'is-active' : ''}`}>
          <span className="side__tag">{names ? short(names.o, 'O') : 'O · P2'}</span>
          <Led value={scores.o} tone="o" />
        </div>
      </div>
    </div>
  )
}
