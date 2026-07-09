import { Routes, Route, Navigate } from 'react-router-dom'
import { GamePage } from './routes/GamePage'
import { AboutPage } from './routes/AboutPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<GamePage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
