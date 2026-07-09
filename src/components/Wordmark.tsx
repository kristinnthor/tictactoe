import { Link } from 'react-router-dom'
import './Wordmark.css'

/** The arcade marquee. Each word stacks like a cabinet header. */
export function Wordmark({ as = 'h1' }: { as?: 'h1' | 'div' }) {
  const Tag = as
  return (
    <Tag className="wordmark" aria-label="Tic Tac Toe Arcade">
      <span className="wordmark__word wordmark__word--x">TIC</span>
      <span className="wordmark__word wordmark__word--o">TAC</span>
      <span className="wordmark__word wordmark__word--p">TOE</span>
      <Link to="/about" className="wordmark__badge" aria-label="How to play">
        ?
      </Link>
    </Tag>
  )
}
