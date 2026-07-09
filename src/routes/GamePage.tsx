import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLocalGame } from '../hooks/useLocalGame'
import { GameScreen } from '../components/GameScreen'
import { useT } from '../lib/i18n'
import type { Names } from '../lib/prefs'

/** Local pass-and-play. Player count (?p=) and names (?x= &o= &y= &z=) come
 *  from the setup screen. */
export function GamePage() {
  const [params] = useSearchParams()
  const { t } = useT()

  const players = Math.min(4, Math.max(2, Number(params.get('p')) || 2))
  const variant = params.get('v') === 'advanced' ? 'advanced' : 'classic'
  const names = useMemo<Names>(
    () => ({
      X: params.get('x') || t('names.playerX'),
      O: params.get('o') || t('names.playerO'),
      Y: params.get('y') || t('names.playerY'),
      Z: params.get('z') || t('names.playerZ'),
    }),
    [params, t],
  )

  const { view, actions } = useLocalGame(players, names, variant)
  return <GameScreen view={view} actions={actions} />
}
