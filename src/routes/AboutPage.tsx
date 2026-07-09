import { Link } from 'react-router-dom'
import { Wordmark } from '../components/Wordmark'
import './AboutPage.css'

export function AboutPage() {
  return (
    <main className="about">
      <header className="about__marquee">
        <Wordmark as="div" />
      </header>

      <h1 className="about__title">How to play</h1>
      <p className="about__lede">
        Two players, one 3×3 grid, one goal: line up three of your mark before your rival does.
      </p>

      <section className="about__section" aria-labelledby="rules">
        <h2 id="rules" className="about__heading">
          The rules
        </h2>
        <ul className="about__list">
          <li>
            <b className="mark-x">X</b> always goes first. Players alternate turns, one mark per turn.
          </li>
          <li>Get three of your marks in a row — across, down, or diagonally — to win the round.</li>
          <li>If every square fills up with no three-in-a-row, it’s a draw (a “cat’s game”).</li>
          <li>The retro scoreboard up top keeps a running tally across rounds. First to bragging rights wins.</li>
        </ul>
      </section>

      <section className="about__section" aria-labelledby="invite">
        <h2 id="invite" className="about__heading">
          Playing with a friend
        </h2>
        <ul className="about__list">
          <li>Tap <b>Invite a friend</b> to create a game session.</li>
          <li>Share the link, or let them scan the QR code with their phone camera.</li>
          <li>
            When they open it, you’re both in the same game — you play <b className="mark-x">X</b>, they
            play <b className="mark-o">O</b>, and moves sync live on both screens.
          </li>
          <li>No sign-up, no account. The session lives as long as you’re playing.</li>
        </ul>
      </section>

      <section className="about__section" aria-labelledby="install">
        <h2 id="install" className="about__heading">
          Add it to your phone
        </h2>
        <ul className="about__list">
          <li>
            <b>iPhone:</b> open in Safari, tap Share, then <b>Add to Home Screen</b>.
          </li>
          <li>
            <b>Android:</b> open in Chrome, tap the menu, then <b>Install app</b> / Add to Home Screen.
          </li>
          <li>It launches full-screen like a native app and works even when you’re offline.</li>
        </ul>
      </section>

      <Link to="/" className="about__back">
        ← Back to the game
      </Link>
    </main>
  )
}
