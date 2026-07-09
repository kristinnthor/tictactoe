import './Scoreboard.css'
import { useT } from '../lib/i18n'
import type { GameStatus, Mark, MarkScores } from '../lib/types'

interface Props {
  marks: Mark[]
  scores: MarkScores
  draws: number
  turn: Mark
  status: GameStatus
  round: number
  names?: Partial<Record<Mark, string>>
}

/** Keep long names from breaking the compact LED layout. */
function short(name: string): string {
  return name.length > 9 ? `${name.slice(0, 8)}…` : name
}

/** A single seven-segment readout with a dim "ghost 88" behind the live value. */
function Led({ value, tone }: { value: number; tone: Mark }) {
  const text = String(Math.min(value, 99)).padStart(2, '0')
  return (
    <span className={`led led--${tone.toLowerCase()}`}>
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

function PlayerTile({
  mark,
  score,
  label,
  active,
}: {
  mark: Mark
  score: number
  label: string
  active: boolean
}) {
  return (
    <div className={`ptile ptile--${mark.toLowerCase()} ${active ? 'is-active' : ''}`}>
      <span className="ptile__tag">{label}</span>
      <Led value={score} tone={mark} />
    </div>
  )
}

export function Scoreboard({ marks, scores, draws, turn, status, round, names }: Props) {
  const { t } = useT()
  const live = status === 'playing'
  const readout =
    status === 'draw'
      ? t('led.tied')
      : status === 'waiting'
        ? t('led.standby')
        : status === 'won'
          ? t('led.roundDone')
          : t('led.round', { n: round })

  const labelFor = (m: Mark) => (names?.[m] ? short(names[m]!) : m)

  return (
    <div className="scoreboard" role="group" aria-label="Scoreboard">
      <div className={`scoreboard__screen sb--n${marks.length}`}>
        <div className="scoreboard__tiles">
          {marks.map((m) => (
            <PlayerTile
              key={m}
              mark={m}
              score={scores[m]}
              label={labelFor(m)}
              active={live && turn === m}
            />
          ))}
        </div>
        <div className="scoreboard__meta">
          <span className="scoreboard__readout" aria-live="polite">
            {readout}
          </span>
          <span className="scoreboard__draws">
            {t(draws === 1 ? 'game.draws.one' : 'game.draws', { n: draws })}
          </span>
        </div>
      </div>
    </div>
  )
}
