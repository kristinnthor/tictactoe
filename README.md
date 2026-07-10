# Tic Tac Toe Arcade

A colorful, lively tic-tac-toe **PWA** you can install on Android and iOS and play
with anyone over a shared link or QR code — no login, no account. Built around an
**arcade-cabinet** visual identity with a retro seven-segment LED scoreboard.

> Live target: **https://tictactoe.kristinn.eu** · Instructions: **/about**

## Features

- **2–4 players** — the board grows with the count (2→3×3, 3→4×4, 4→5×5) with
  signs X, O, Y, Z. Still first to three-in-a-row. Works online and in pass & play.
- **Online realtime play** — invite friends with a link or QR code; every phone
  shares one live session and moves sync instantly. Server-authoritative moves
  (validated in Postgres) so the game can't be cheated or desynced.
- **Pass & play** — 2–4 players on one device, fully offline.
- **Vs computer** — Easy / Medium / Impossible (minimax) opponent that never loses.
- **Vanishing marks** — optional variant: each player keeps only 3 marks, so
  placing a 4th removes their oldest. Works in every mode.
- **Retro LED scoreboard** — seven-segment digits that roll on every score.
- **Bilingual** — Icelandic + English, following the device language, with a toggle.
- **Editable names & persistent scores** across rounds.
- **Installable PWA** — add to home screen, works offline, full-screen.
- Accessible: keyboard focus, ARIA board/status, `prefers-reduced-motion` respected.

## Tech stack

- **React 18 + TypeScript + Vite**, `vite-plugin-pwa` for the manifest + service worker.
- **Supabase** for realtime multiplayer: an isolated `tictactoe` Postgres schema,
  `SECURITY DEFINER` RPCs for validated moves, and Realtime for live sync.
- Pure, unit-tested game engine (`src/lib/game.ts`) shared by every mode.

## Getting started

```bash
npm install
cp .env.example .env      # fill in your Supabase URL + publishable key
npm run dev               # http://localhost:5173
```

Online play needs the two `VITE_SUPABASE_*` variables. Without them the app still
runs in local/offline mode; the "Invite a friend" button is disabled.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm test` | Run the unit tests (Vitest) |
| `npm run build` | Type-check + production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run gen:icons` | Regenerate PWA icons from the SVG source |

## Backend

The database schema and RPCs live in [`supabase/migrations`](supabase/migrations).
They target an isolated `tictactoe` schema so the game never touches other tables
in the same project. See [`docs/DEPLOY.md`](docs/DEPLOY.md) for hosting and domain setup.

## Project structure

```
src/
  lib/        game engine, types, supabase client, online session adapter
  hooks/      useLocalGame, useOnlineGame
  components/ Scoreboard (LED), Board, Wordmark, InvitePanel, GameScreen
  routes/     Home, GamePage (local), OnlineGame, AboutPage
supabase/migrations/   SQL for the tictactoe schema + RPCs
```

## License

Released under the [MIT License](LICENSE).
