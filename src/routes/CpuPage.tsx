import { useSearchParams } from 'react-router-dom'
import { useVsComputerGame } from '../hooks/useVsComputerGame'
import { GameScreen } from '../components/GameScreen'
import { useT } from '../lib/i18n'
import type { Difficulty } from '../lib/ai'
import type { Mark } from '../lib/game'

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'impossible']

/** Vs computer. Config arrives via ?diff= &mark= &name= query params. */
export function CpuPage() {
  const [params] = useSearchParams()
  const { t } = useT()
  const diffParam = params.get('diff') as Difficulty
  const difficulty: Difficulty = DIFFICULTIES.includes(diffParam) ? diffParam : 'medium'
  const mark: Mark = params.get('mark') === 'O' ? 'O' : 'X'
  const name = params.get('name') || t('names.you')
  const variant = params.get('v') === 'advanced' ? 'advanced' : 'classic'

  const { view, actions } = useVsComputerGame(difficulty, mark, name, t('names.computer'), variant)
  return <GameScreen view={view} actions={actions} />
}
