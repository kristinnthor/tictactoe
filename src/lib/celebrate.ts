import confetti from 'canvas-confetti'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const COLORS: Record<'X' | 'O' | 'Y' | 'Z', string[]> = {
  X: ['#FF3D7F', '#FEE440', '#EDE6FF'],
  O: ['#00E5D4', '#FEE440', '#EDE6FF'],
  Y: ['#A16BFF', '#FEE440', '#EDE6FF'],
  Z: ['#FF9F1C', '#FEE440', '#EDE6FF'],
}

/** A short celebratory burst in the winner's colors. No-op if reduced motion. */
export function celebrate(winner: 'X' | 'O' | 'Y' | 'Z') {
  if (prefersReducedMotion()) return
  const colors = COLORS[winner]
  const shots = [
    { spread: 60, startVelocity: 45, particleCount: 40 },
    { spread: 100, startVelocity: 30, particleCount: 30, decay: 0.92 },
  ]
  for (const s of shots) {
    confetti({ ...s, origin: { y: 0.35 }, colors, scalar: 0.9, ticks: 160 })
  }
}
