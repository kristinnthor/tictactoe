import { Routes, Route, Navigate } from 'react-router-dom'
import { Home } from './routes/Home'
import { GamePage } from './routes/GamePage'
import { CpuPage } from './routes/CpuPage'
import { OnlineGame } from './routes/OnlineGame'
import { AboutPage } from './routes/AboutPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/play" element={<GamePage />} />
      <Route path="/cpu" element={<CpuPage />} />
      <Route path="/online/:gameId" element={<OnlineGame />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
