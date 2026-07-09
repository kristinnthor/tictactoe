import { useLocalGame } from '../hooks/useLocalGame'
import { GameScreen } from '../components/GameScreen'

/**
 * Local pass-and-play. Online realtime play is layered on in a later route
 * that reuses the same <GameScreen />.
 */
export function GamePage() {
  const { view, actions } = useLocalGame()
  return <GameScreen view={view} actions={actions} />
}
