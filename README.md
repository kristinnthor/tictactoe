# Tic-Tac-Toe — Design & Functionality Spec

A polished tic-tac-toe (X and O) game with local two-player mode and a computer
opponent, playable on Android, iOS, and web (PWA). Bilingual Icelandic/English,
following the device language with a manual override. Bright, kid-friendly
visual style: rounded cards, playful colors, satisfying animations.

## Game rules

- 3×3 grid; X always moves first. Players alternate placing their mark in an
  empty cell.
- First to get three in a row (horizontal, vertical, or diagonal) wins; a full
  board with no winner is a draw.
- The winning line is highlighted; the result triggers a short celebration
  (confetti) and a result banner.

## Game modes

1. **Two players, one device** — pass-and-play; player names editable
   (defaults "Player X" / "Player O").
2. **Vs computer** — three difficulties:
   - **Easy:** random valid move.
   - **Medium:** wins if it can this turn, blocks if the opponent can,
     otherwise random.
   - **Impossible:** minimax (with the 3×3 board this is trivially fast);
     never loses.
   - Player picks their mark; X still opens, so the computer opens when it
     holds X.

## Screens

1. **Home** — logo/title, mode picker (2 players / vs computer), difficulty
   selector (visible only for vs computer), mark picker, Start button,
   language toggle (IS/EN), scoreboard summary.
2. **Game** — the board (large tap targets, ≥64dp cells), current-turn
   indicator ("X's turn" with the active player's name), move animation (mark
   scales/pops in), win-line strike-through animation, and buttons:
   **Play again** (same settings, loser opens next round) and **Home**.
3. **Score** — session scoreboard (X wins / O wins / draws), persisted locally
   (`shared_preferences`) so it survives restarts; a "Reset scores" action
   with confirm.

## Architecture

- **State:** a pure-Dart `GameEngine` class with no Flutter imports — `board`
  (`List<int?>` of 9), `currentPlayer`, `move(index)`, `winner`,
  `winningLine`, `isDraw`, plus the three AI strategies. Fully unit-testable.
- **UI:** one `ChangeNotifier`/`ValueNotifier` game controller feeding the
  board widget; screens never contain game logic.
- **L10n:** `flutter gen-l10n` with `app_en.arb` + `app_is.arb`, identical key
  sets.
- **No backend** — everything local; the PWA is a static Flutter web build.

## Tests

- Unit tests for `GameEngine`: all 8 win lines, draw detection, illegal move
  rejection (occupied cell, move after game over), and "impossible AI never
  loses" (exhaustive play-out of every game vs a random opponent).
- Widget test: tapping cells alternates marks; result banner appears on a win.

## Nice-to-have (later)

- Sound effects + haptics on move/win, dark mode, a 4×4 "big board" variant,
  and online play between two devices.
