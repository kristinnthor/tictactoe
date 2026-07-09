import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLocalGame } from '../hooks/useLocalGame'
import { GameScreen } from '../components/GameScreen'

/** Local pass-and-play. Player names arrive via ?x= &o= query params. */
export function GamePage() {
  const [params] = useSearchParams()
  const names = useMemo(
    () => ({
      x: params.get('x') || 'Player X',
      o: params.get('o') || 'Player O',
    }),
    [params],
  )
  const { view, actions } = useLocalGame(names)
  return <GameScreen view={view} actions={actions} />
}
