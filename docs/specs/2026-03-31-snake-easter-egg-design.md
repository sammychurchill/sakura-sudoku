# Snake Easter Egg — Design Spec

## Problem Statement

The Sakura Sudoku game needs a hidden easter egg: a secret Snake mini-game
activated by double-tapping spacebar. This adds delight and replayability
for players who discover it.

## Proposed Solution

### Architecture: Self-Contained Snake Module

Add a new file `src/snake.ts` that owns all Snake game logic, state, and
canvas rendering. A thin integration layer in `src/main.ts` handles the
double-spacebar detection and mode switching.

### Activation

- **Trigger:** Two spacebar presses within 500ms.
- **Detection:** Track the timestamp of the last spacebar `keydown` event
  in `main.ts`. On the second press within the window, toggle mode.
- **Spacebar must not interfere** with existing keyboard shortcuts (none
  currently use spacebar).

### Snake Game Behavior

- **Rendering:** A new `<canvas>` element created dynamically and overlaid
  on `#grid-container` using `position: absolute` to match the grid's
  exact dimensions.
- **Theme:** Sakura-themed — pink/coral snake body, blossom-shaped food
  pellets, warm beige background matching `--bg-warm`. Uses existing CSS
  variable values for color consistency.
- **Gameplay:**
  - Snake moves on a grid (cell-based movement).
  - Arrow keys control direction.
  - Eating food grows the snake and increments score.
  - Speed increases as score grows (starting ~150ms tick, decreasing by
    ~5ms per food eaten, minimum ~80ms).
  - Game over on wall collision or self collision.
  - Score displayed on the canvas overlay.
- **Grid sizing:** The snake grid subdivides the canvas into a square grid
  (e.g., 20x20 cells) scaled to match the overlay dimensions.

### Exiting Snake Mode

Three ways to return to Sudoku:

1. **Double-spacebar** (same 500ms window) — toggles back.
2. **Escape key** — immediate exit.
3. **Game over** — after a brief delay (~1.5s) showing final score, auto-
   returns to Sudoku.

### Sudoku State During Snake

- **Timer:** Paused via `pauseTimer()` on Snake entry, resumed via
  `resumeTimer()` on exit.
- **Sudoku UI:** Hidden (grid, number pad, tools get `display: none` or
  `visibility: hidden`) while the snake canvas is visible.
- **Game state:** Sudoku state is untouched — fully preserved on return.
- **Petals:** Continue animating (they're on a separate full-screen canvas).

### Mode Management

`main.ts` tracks a simple `let snakeActive = false` flag:

- When activating: pause Sudoku timer, create/show snake canvas, start
  snake game loop, suppress Sudoku keyboard handlers.
- When deactivating: stop snake game loop, remove/hide snake canvas,
  resume Sudoku timer, restore Sudoku keyboard handlers.

Arrow keys are routed to Snake when active, to Sudoku when inactive.

### New Files

| File | Purpose |
|---|---|
| `src/snake.ts` | Snake game engine: state, tick loop, canvas rendering, input |

### Modified Files

| File | Changes |
|---|---|
| `src/main.ts` | Double-spacebar detection, mode toggle, keyboard routing |
| `src/style.css` | Positioning for snake canvas overlay, `position: relative` on grid-container if not already set |

### Visual Flourishes (Medium Complexity)

- Snake body segments have slight color gradient (darker head, lighter tail).
- Food pellets are drawn as simple 5-petal blossom shapes.
- Score shown in top-right corner of canvas with Quicksand font.
- Brief "Game Over" text with final score and high score on canvas before
  auto-return.
- High score persisted to `localStorage` (key: `sakura-snake-highscore`).
- Subtle entrance/exit transition (canvas fade in/out, ~200ms).

## Scope

### In Scope

- Double-spacebar activation/deactivation (500ms window)
- Escape key exit
- Auto-return on game over with score display
- Sakura-themed Snake rendering on canvas overlay
- Arrow key controls for Snake
- Speed increase as score grows
- Score display
- Sudoku timer pause/resume on mode switch
- Canvas fade transition

### Out of Scope

- High score persistence beyond localStorage (e.g., server-side)
- Sound effects
- Touch/swipe controls for Snake
- Any visual hint that the easter egg exists
- Mobile-specific layouts for Snake
- Multiplayer or AI snake
- Configurable snake game settings

## Tradeoffs

- **New canvas vs reusing petals canvas:** Creating a dedicated canvas adds
  one more DOM element but avoids coupling Snake rendering to the petal
  particle system. The petal canvas is full-screen; the snake canvas is
  grid-sized. Separate canvases is cleaner.
- **Self-contained module vs extending game state:** Keeping Snake in its
  own file means the Sudoku state management stays untouched. The downside
  is Snake doesn't participate in the pub/sub pattern, but it doesn't need
  to — it's a fully independent mini-game.
- **Minimal persistence:** Only high score in localStorage. No server-side
  storage, no leaderboards — keeps scope small while rewarding repeat play.

## Open Questions

None.

## Phases

### Phase 1: Snake Easter Egg (1 phase, 2 chunks)

**Goal:** Implement the complete Snake easter egg feature.

**Complexity:** Low — single concern (new mini-game), thin integration
surface, no changes to existing game logic.

| Chunk | Goal | Key Risk |
|---|---|---|
| 1.1 Snake Game Engine | Self-contained `snake.ts` with all game logic and canvas rendering | Canvas rendering edge cases (sizing, font loading) |
| 1.2 Mode Switching Integration | Wire snake into main.ts with double-spacebar detection, CSS overlay | Keyboard routing conflicts |

**Plan document:** `docs/plans/2026-03-31-snake-easter-egg.md`
