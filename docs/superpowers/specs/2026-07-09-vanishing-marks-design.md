# Vanishing Marks — Design Spec

**Date:** 2026-07-09
**Status:** Approved for planning

## Overview

Add an optional **"Vanishing marks"** game variant to Tic Tac Toe Arcade. Each
player may have at most **3 of their own marks** on the board at once. When a
player places a 4th mark, their **oldest** mark is removed and that cell becomes
available again. The variant is available in **all three modes** — pass & play,
vs computer, and online invite.

This is a per-game choice made at setup (baked into online sessions by the
creator). Classic tic-tac-toe remains the default and is unchanged in behavior.

## Terminology

- **Variant:** `'classic'` | `'advanced'`. `'advanced'` = vanishing marks.
- **Queue:** each player's occupied cells in placement order (oldest first).
- **MAX_MARKS:** `3` — per-player cap in the advanced variant.

## Rules

1. Players alternate; X moves first (unchanged).
2. A move places the current player's mark on any **empty** cell.
3. In `advanced`, once a player already has `MAX_MARKS` (3) marks on the board,
   placing another **removes their oldest mark** (freeing that cell) as part of
   the same move. Net: a player never exceeds 3 marks.
4. Removal only ever affects the **moving player's own** oldest mark; the
   opponent's marks are never touched by a placement.
5. Win = three of one mark in a row (across/down/diagonal) on the board **after**
   the placement and any removal. Because a player has exactly 3 marks after a
   removal, the removed mark can never be part of the winning line, so win
   detection on the resulting board is correct with no special-casing.
6. **No draws in `advanced`.** The board holds at most 6 marks, so it never fills;
   a game continues until someone wins. (Positions can repeat; that is not a draw
   — the game simply continues.)
7. A player cannot place on an occupied cell, including their own soon-to-vanish
   oldest mark (it is still occupied at the moment of choosing). No "reinforcing."

### Edge cases (decided)

- **Win on a vanishing move:** allowed and detected — the just-placed mark can
  complete a line using the player's 3 current marks.
- **Freeing a cell for the opponent:** a removal can open a cell the opponent
  then uses; that is intended.
- **Classic unchanged:** with `variant = 'classic'`, no queue trimming happens
  and draws work exactly as today.

## Engine design (`src/lib/game.ts`)

Approach **A — per-player move queues**. Add advanced-aware state and pure
functions alongside the existing board-only helpers (which classic play and the
classic AI keep using unchanged).

```ts
export type Variant = 'classic' | 'advanced'
export const MAX_MARKS = 3

export interface GameState {
  board: Board          // length 9, as today
  xCells: number[]      // X's cells, oldest-first
  oCells: number[]      // O's cells, oldest-first
}

export function newState(): GameState

/** Apply a move. Returns null if illegal (bad cell / occupied / game decided).
 *  `removed` is the cell that vanished this move, or null. */
export function play(
  state: GameState,
  cell: number,
  mark: Mark,
  variant: Variant,
): { state: GameState; removed: number | null } | null

/** The cell that will vanish if `mark` plays now (advanced + player already at
 *  MAX_MARKS), else null. Drives the UI "about to vanish" cue. */
export function nextToVanish(state: GameState, mark: Mark, variant: Variant): number | null
```

- `play` clones the board, places the mark, appends the cell to that player's
  queue, and — in `advanced` when the queue length exceeds `MAX_MARKS` — shifts
  off the oldest cell and clears it on the board (`removed` = that cell).
- Existing `findWinner`, `evaluate`, `applyMove`, `emptyBoard`, `nextTurn`,
  `WIN_LINES` stay as-is. Status derivation: `win` if `findWinner`, else `draw`
  only when `variant === 'classic' && isFull`, else `playing`.

## AI design (`src/lib/ai.ts`)

- `easy` and `medium` read only the current board and are **unchanged** — they
  work for both variants (a winning/blocking cell is still a winning/blocking
  cell).
- `impossible` in `advanced` cannot rely on the board filling, so it becomes a
  **depth-limited minimax** over `GameState` (simulating removals), depth cap
  ~8 plies, with a heuristic evaluation at the horizon (weight immediate wins;
  otherwise score open 2-in-a-row lines for the AI minus the opponent). The
  depth cap guarantees termination despite non-terminating games.
- `impossible` in `classic` is **unchanged** (full minimax; provably never
  loses).
- New entry point `chooseMoveAdvanced(state, me, difficulty)`; the classic
  `chooseMove(board, me, difficulty)` is untouched.

**Honesty note:** in `advanced`, Impossible is very strong but **not provably
unbeatable**. The AI test asserts it takes an immediate win and blocks an
immediate loss, not exhaustive "never loses."

## Online / backend design (Supabase, `tictactoe` schema)

Migration `0003_tictactoe_variant.sql`:

- `tictactoe.games` gains:
  - `variant text not null default 'classic'`
  - `x_cells int[] not null default '{}'`
  - `o_cells int[] not null default '{}'`
- `ttt_create_game(p_player text, p_variant text default 'classic')` — stores the
  variant chosen by the creator. (Drop the old 1-arg version to avoid overload
  ambiguity; the client always passes the variant.)
- `ttt_make_move` — after placing, in `advanced`: append the cell to the mover's
  array; if length > `MAX_MARKS`, pop the oldest and clear that board cell. Then
  run the existing win check. The draw branch is naturally unreachable in
  `advanced` (board never full) and stays as-is.
- `ttt_rematch` — also resets `x_cells`/`o_cells` to `'{}'`; keeps `variant` and
  scores; alternates the starting player as today.
- RLS and the realtime publication are unchanged; the new columns flow through
  `to_jsonb(g)` in `ttt_get_game` and realtime UPDATE payloads automatically.

Frontend online adapter (`onlineSession.ts` / `useOnlineGame.ts`):
- `createGame(playerId, variant)` passes `p_variant`.
- `GameRow` gains `variant`, `x_cells`, `o_cells`; the row → `GameView` mapping
  exposes `variant` and computes the vanishing cue from the arrays.

## UI design

**Setup toggle (Home):** a switch labeled **"Vanishing marks"** with subtext
*"3 marks each — your oldest disappears."* Shown for all three modes. For online,
the creator's choice is embedded in the session; joiners inherit it.

**Board cues (advanced only):**
- The mark that will vanish on the current mover's next placement (their oldest,
  once they hold 3) gets a **pulsing dashed "about-to-vanish" outline** in the
  player's color.
- When a mark is removed, it **fades/scales out**. The `Board` detects a cell
  that went filled→empty between renders and plays the fade — this works
  uniformly for local, CPU, and online (realtime) without threading extra state.
- A one-line hint under the status in advanced mode restates the rule.
- All new motion respects `prefers-reduced-motion` (cue becomes a static
  outline; no fade).

**GameView additions:** `variant?: Variant` and `vanishingCell?: number | null`
(the current mover's oldest when applicable). No change to existing consumers of
`GameView` beyond the `Board`/`GameScreen` reading these optional fields.

## Scores & persistence

Advanced keeps a **separate** persisted offline scoreboard from classic so
tallies don't mix. `prefs.ts` score helpers become keyed by `mode` + `variant`
(e.g. `ttt.scores.local.advanced`); classic keeps its current keys for
backward compatibility. Online scores remain per-session in the DB (unaffected).

## Internationalization

New keys in `en` + `is` catalogs: the toggle label, the toggle subtext, and the
in-game hint line. All other strings reused.

## Testing

- **Engine (`game.test.ts`):** `play` places and enqueues; the 4th placement
  removes the oldest and frees its cell; a win formed after a vanish is detected;
  `nextToVanish` returns the right cell only when a player holds 3 in advanced;
  classic `play` never trims and still yields draws.
- **AI (`ai.test.ts`):** advanced `impossible` returns a legal move, takes an
  immediate win, and blocks an immediate loss.

## Out of scope (YAGNI)

- Provably-perfect AI in the advanced variant.
- Configurable mark cap (fixed at 3).
- Persisting online advanced scores beyond the live session.
- Any change to classic-mode behavior.
