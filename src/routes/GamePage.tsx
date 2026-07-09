import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLocalGame } from '../hooks/useLocalGame'
import { GameScreen } from '../components/GameScreen'
import { useT } from '../lib/i18n'

/** Local pass-and-play. Player names arrive via ?x= &o= query params. */
export function GamePage() {
  const [params] = useSearchParams()
  const { t } = useT()
  const names = useMemo(
    () => ({
      x: params.get('x') || t('names.playerX'),
      o: params.get('o') || t('names.playerO'),
    }),
    [params, t],
  )
  const variant = params.get('v') === 'advanced' ? 'advanced' : 'classic'
  const { view, actions } = useLocalGame(names, variant)
  return <GameScreen view={view} actions={actions} />
}
