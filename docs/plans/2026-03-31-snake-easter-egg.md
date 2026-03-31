# Plan: Snake Easter Egg

## Goal
Add a hidden Snake mini-game to Sakura Sudoku, activated by double-tapping
spacebar. The Snake game renders on a canvas overlay on the Sudoku grid,
uses the sakura color palette, increases speed as the player scores, saves
high scores to localStorage, and provides three exit paths (double-spacebar,
Escape, game over auto-return).

## Architecture
Self-contained `src/snake.ts` module owns all Snake logic, state, and
canvas rendering. A thin integration layer in `src/main.ts` handles
double-spacebar detection, mode switching, and keyboard routing. See
`docs/specs/2026-03-31-snake-easter-egg-design.md` for full design spec.

## Tech Stack
TypeScript, HTML5 Canvas, Vite (build), localStorage (high score).
No new dependencies.

## Agentic Execution Note
Each chunk below is designed to be executed by a fresh subagent via the
execute-phase skill. See that skill for execution protocol.

---

## Phase 1: Snake Easter Egg

### Chunk 1.1: Snake Game Engine

**Goal:** Create the self-contained Snake game module with all game logic,
canvas rendering, and public API.

**Files:**
- `src/snake.ts` (create)

**Steps:**

- [ ] Step 1: Create `src/snake.ts` with types, constants, and module state

```typescript
// Snake mini-game — sakura-themed easter egg

// ========== Types ==========
interface Point {
  x: number;
  y: number;
}

interface SnakeState {
  snake: Point[];
  direction: Point;
  nextDirection: Point;
  food: Point;
  score: number;
  highScore: number;
  gameOver: boolean;
  speed: number;
}

// ========== Constants ==========
const GRID_SIZE = 20;
const INITIAL_SPEED = 150;
const SPEED_DECREASE = 5;
const MIN_SPEED = 80;
const GAME_OVER_DELAY = 1500;
const LS_KEY = 'sakura-snake-highscore';

const COLORS = {
  bg: '#fdf2ea',
  gridLine: '#f5e6dc',
  snakeHead: '#d4708a',
  snakeTail: '#f8c8d4',
  food: '#e8889c',
  foodCenter: '#f0b8c8',
  text: '#4a3a3a',
  textLight: '#8a7a7a',
  accent: '#e8889c',
  scoreBox: 'rgba(255, 245, 240, 0.9)',
};

// ========== Module State ==========
let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let state: SnakeState | null = null;
let tickTimeout: ReturnType<typeof setTimeout> | null = null;
let onExitCallback: (() => void) | null = null;
let cellSize = 0;
```

- [ ] Step 2: Add high score persistence and food spawning

```typescript
// ========== High Score ==========
function loadHighScore(): number {
  try {
    return parseInt(localStorage.getItem(LS_KEY) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveHighScore(score: number): void {
  try {
    localStorage.setItem(LS_KEY, score.toString());
  } catch {
    // localStorage may be unavailable
  }
}

// ========== Food ==========
function spawnFood(): Point {
  while (true) {
    const p = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    if (!state!.snake.some(s => s.x === p.x && s.y === p.y)) return p;
  }
}
```

- [ ] Step 3: Add canvas drawing functions (background, snake, blossom food, score)

```typescript
// ========== Drawing ==========
function drawBackground() {
  ctx!.fillStyle = COLORS.bg;
  ctx!.fillRect(0, 0, canvas!.width, canvas!.height);

  // Subtle grid lines
  ctx!.strokeStyle = COLORS.gridLine;
  ctx!.lineWidth = 0.5;
  for (let i = 0; i <= GRID_SIZE; i++) {
    const pos = i * cellSize;
    ctx!.beginPath();
    ctx!.moveTo(pos, 0);
    ctx!.lineTo(pos, canvas!.height);
    ctx!.stroke();
    ctx!.beginPath();
    ctx!.moveTo(0, pos);
    ctx!.lineTo(canvas!.width, pos);
    ctx!.stroke();
  }
}

function drawSnake() {
  const { snake } = state!;
  for (let i = snake.length - 1; i >= 0; i--) {
    const seg = snake[i];
    const t = snake.length > 1 ? i / (snake.length - 1) : 1;
    // Gradient from tail (#f8c8d4) to head (#d4708a)
    const r = Math.round(248 - t * (248 - 212));
    const g = Math.round(200 - t * (200 - 112));
    const b = Math.round(212 - t * (212 - 138));
    ctx!.fillStyle = `rgb(${r}, ${g}, ${b})`;

    const x = seg.x * cellSize;
    const y = seg.y * cellSize;
    const padding = 1;
    const radius = cellSize * 0.2;

    ctx!.beginPath();
    ctx!.roundRect(
      x + padding, y + padding,
      cellSize - padding * 2, cellSize - padding * 2,
      radius,
    );
    ctx!.fill();
  }

  // Eyes on head
  if (snake.length > 0) {
    const head = snake[0];
    const cx = head.x * cellSize + cellSize / 2;
    const cy = head.y * cellSize + cellSize / 2;
    const eyeSize = cellSize * 0.1;
    const eyeOffset = cellSize * 0.15;
    const dir = state!.direction;
    const perpX = -dir.y;
    const perpY = dir.x;

    ctx!.fillStyle = '#3a2e2e';
    ctx!.beginPath();
    ctx!.arc(
      cx + dir.x * eyeOffset + perpX * eyeOffset,
      cy + dir.y * eyeOffset + perpY * eyeOffset,
      eyeSize, 0, Math.PI * 2,
    );
    ctx!.fill();
    ctx!.beginPath();
    ctx!.arc(
      cx + dir.x * eyeOffset - perpX * eyeOffset,
      cy + dir.y * eyeOffset - perpY * eyeOffset,
      eyeSize, 0, Math.PI * 2,
    );
    ctx!.fill();
  }
}

function drawBlossom(cx: number, cy: number, size: number) {
  const petalCount = 5;
  ctx!.fillStyle = COLORS.food;
  for (let i = 0; i < petalCount; i++) {
    const angle = (i / petalCount) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(angle) * size * 0.35;
    const py = cy + Math.sin(angle) * size * 0.35;
    ctx!.beginPath();
    ctx!.arc(px, py, size * 0.3, 0, Math.PI * 2);
    ctx!.fill();
  }
  ctx!.fillStyle = COLORS.foodCenter;
  ctx!.beginPath();
  ctx!.arc(cx, cy, size * 0.18, 0, Math.PI * 2);
  ctx!.fill();
}

function drawFood() {
  const { food } = state!;
  const cx = food.x * cellSize + cellSize / 2;
  const cy = food.y * cellSize + cellSize / 2;
  drawBlossom(cx, cy, cellSize * 0.8);
}

function drawScore() {
  const { score, highScore } = state!;

  ctx!.font = `600 ${cellSize * 0.7}px Quicksand, sans-serif`;
  ctx!.textAlign = 'right';
  ctx!.textBaseline = 'top';

  const scoreText = `${score}`;
  const hsText = `Best: ${highScore}`;
  const scoreMetrics = ctx!.measureText(scoreText);
  const hsMetrics = ctx!.measureText(hsText);
  const maxW = Math.max(scoreMetrics.width, hsMetrics.width);

  ctx!.fillStyle = COLORS.scoreBox;
  ctx!.beginPath();
  ctx!.roundRect(
    canvas!.width - maxW - cellSize * 1.2,
    cellSize * 0.3,
    maxW + cellSize,
    cellSize * 1.8,
    cellSize * 0.3,
  );
  ctx!.fill();

  ctx!.fillStyle = COLORS.text;
  ctx!.fillText(scoreText, canvas!.width - cellSize * 0.5, cellSize * 0.5);

  ctx!.font = `400 ${cellSize * 0.45}px Quicksand, sans-serif`;
  ctx!.fillStyle = COLORS.textLight;
  ctx!.fillText(hsText, canvas!.width - cellSize * 0.5, cellSize * 1.3);
}

function drawGameOver() {
  ctx!.fillStyle = 'rgba(254, 249, 244, 0.8)';
  ctx!.fillRect(0, 0, canvas!.width, canvas!.height);

  const centerX = canvas!.width / 2;
  const centerY = canvas!.height / 2;
  ctx!.textAlign = 'center';
  ctx!.textBaseline = 'middle';

  ctx!.font = `700 ${cellSize * 1.2}px Quicksand, sans-serif`;
  ctx!.fillStyle = COLORS.accent;
  ctx!.fillText('Game Over', centerX, centerY - cellSize);

  ctx!.font = `600 ${cellSize * 0.8}px Quicksand, sans-serif`;
  ctx!.fillStyle = COLORS.text;
  ctx!.fillText(`Score: ${state!.score}`, centerX, centerY + cellSize * 0.3);

  if (state!.score >= state!.highScore && state!.score > 0) {
    ctx!.font = `700 ${cellSize * 0.6}px Quicksand, sans-serif`;
    ctx!.fillStyle = COLORS.accent;
    ctx!.fillText('New Best!', centerX, centerY + cellSize * 1.3);
  } else {
    ctx!.font = `400 ${cellSize * 0.55}px Quicksand, sans-serif`;
    ctx!.fillStyle = COLORS.textLight;
    ctx!.fillText(`Best: ${state!.highScore}`, centerX, centerY + cellSize * 1.3);
  }
}

function render() {
  if (!ctx || !canvas || !state) return;
  drawBackground();
  drawFood();
  drawSnake();
  drawScore();
  if (state.gameOver) drawGameOver();
}
```

- [ ] Step 4: Add game loop, collision logic, and cleanup

```typescript
// ========== Game Logic ==========
function tick() {
  if (!state || state.gameOver) return;

  state.direction = { ...state.nextDirection };

  const head = state.snake[0];
  const newHead = {
    x: head.x + state.direction.x,
    y: head.y + state.direction.y,
  };

  // Wall collision
  if (newHead.x < 0 || newHead.x >= GRID_SIZE ||
      newHead.y < 0 || newHead.y >= GRID_SIZE) {
    endGame();
    return;
  }

  // Self collision
  if (state.snake.some(s => s.x === newHead.x && s.y === newHead.y)) {
    endGame();
    return;
  }

  state.snake.unshift(newHead);

  if (newHead.x === state.food.x && newHead.y === state.food.y) {
    state.score++;
    if (state.score > state.highScore) {
      state.highScore = state.score;
      saveHighScore(state.highScore);
    }
    state.food = spawnFood();
    state.speed = Math.max(MIN_SPEED, state.speed - SPEED_DECREASE);
  } else {
    state.snake.pop();
  }

  render();
  tickTimeout = setTimeout(tick, state.speed);
}

function endGame() {
  state!.gameOver = true;
  render();
  setTimeout(() => {
    cleanup();
    onExitCallback?.();
  }, GAME_OVER_DELAY);
}

function cleanup() {
  if (tickTimeout) {
    clearTimeout(tickTimeout);
    tickTimeout = null;
  }
  if (canvas) {
    canvas.style.opacity = '0';
    setTimeout(() => {
      canvas?.remove();
      canvas = null;
      ctx = null;
    }, 200);
  }
  state = null;
}
```

- [ ] Step 5: Add public API exports

```typescript
// ========== Public API ==========
export function initSnake(container: HTMLElement, onExit: () => void): void {
  onExitCallback = onExit;

  canvas = document.createElement('canvas');
  canvas.id = 'snake-canvas';
  canvas.width = container.clientWidth;
  canvas.height = container.clientHeight;
  canvas.style.opacity = '0';
  container.appendChild(canvas);

  // Fade in
  requestAnimationFrame(() => {
    if (canvas) canvas.style.opacity = '1';
  });

  ctx = canvas.getContext('2d')!;
  cellSize = canvas.width / GRID_SIZE;

  const mid = Math.floor(GRID_SIZE / 2);
  state = {
    snake: [
      { x: mid, y: mid },
      { x: mid - 1, y: mid },
      { x: mid - 2, y: mid },
    ],
    direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 },
    food: { x: 0, y: 0 },
    score: 0,
    highScore: loadHighScore(),
    gameOver: false,
    speed: INITIAL_SPEED,
  };
  state.food = spawnFood();

  render();
  tickTimeout = setTimeout(tick, state.speed);
}

export function stopSnake(): void {
  cleanup();
}

export function handleSnakeKey(key: string): boolean {
  if (!state || state.gameOver) return false;

  const { direction } = state;
  switch (key) {
    case 'ArrowUp':
      if (direction.y !== 1) state.nextDirection = { x: 0, y: -1 };
      return true;
    case 'ArrowDown':
      if (direction.y !== -1) state.nextDirection = { x: 0, y: 1 };
      return true;
    case 'ArrowLeft':
      if (direction.x !== 1) state.nextDirection = { x: -1, y: 0 };
      return true;
    case 'ArrowRight':
      if (direction.x !== -1) state.nextDirection = { x: 1, y: 0 };
      return true;
    default:
      return false;
  }
}

export function isSnakeActive(): boolean {
  return state !== null;
}
```

**Tests:**
- No automated test framework exists in this project. Verification is
  manual: `npm run build` must succeed with no TypeScript errors.

**Acceptance Criteria:**
- [ ] `src/snake.ts` exists and exports `initSnake`, `stopSnake`,
  `handleSnakeKey`, and `isSnakeActive`
- [ ] `npm run build` succeeds with no TypeScript errors

---

### Chunk 1.2: Mode Switching Integration

**Goal:** Wire the Snake game into the main app with double-spacebar
activation, keyboard routing, timer pause/resume, and canvas overlay CSS.

**Files:**
- `src/style.css` (modify)
- `src/main.ts` (modify)

**Steps:**

- [ ] Step 1: Add CSS rules for the snake canvas overlay to `src/style.css`

Append before the responsive tweaks section:

```css
/* ========== Snake Overlay ========== */
#grid-container {
  position: relative;
}

#snake-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: calc(var(--radius) - 2px);
  transition: opacity 0.2s;
  z-index: 10;
}
```

Note: `#grid-container` already has styles defined earlier in the file.
The `position: relative` rule must be added to the existing `#grid-container`
block (line 153), not as a new duplicate selector. Alternatively, add it as
a separate rule — CSS cascade handles the merge.

- [ ] Step 2: Add snake import and mode switching functions to `src/main.ts`

Add to the import section at the top:

```typescript
import { initSnake, stopSnake, handleSnakeKey, isSnakeActive } from './snake';
```

Add after the `let cells` declaration (line 35):

```typescript
let lastSpaceTime = 0;

const gridContainer = document.getElementById('grid-container')!;

function activateSnake() {
  pauseTimer();
  initSnake(gridContainer, deactivateSnake);
}

function deactivateSnake() {
  if (isSnakeActive()) stopSnake();
  resumeTimer();
}
```

- [ ] Step 3: Modify the keydown handler in `src/main.ts` to detect
  double-spacebar and route keys to Snake when active

Replace the existing keydown handler (lines 225-263) with:

```typescript
  document.addEventListener('keydown', (e) => {
    // Double-spacebar detection for snake easter egg
    if (e.key === ' ') {
      e.preventDefault();
      const now = Date.now();
      if (now - lastSpaceTime < 500) {
        lastSpaceTime = 0;
        if (isSnakeActive()) {
          deactivateSnake();
        } else {
          activateSnake();
        }
      } else {
        lastSpaceTime = now;
      }
      return;
    }

    // Route keys to snake when active
    if (isSnakeActive()) {
      if (e.key === 'Escape') {
        deactivateSnake();
        return;
      }
      handleSnakeKey(e.key);
      return;
    }

    // Sudoku keyboard controls
    const num = parseInt(e.key);
    if (num >= 1 && num <= 9) {
      placeNumber(num);
      return;
    }
    switch (e.key) {
      case 'Backspace':
      case 'Delete':
        eraseCell();
        break;
      case 'z':
        if (e.ctrlKey || e.metaKey) undo();
        break;
      case 'p':
        togglePencilMode();
        break;
      case 'ArrowUp': {
        const s = getState();
        if (s.selectedRow > 0) selectCell(s.selectedRow - 1, s.selectedCol);
        break;
      }
      case 'ArrowDown': {
        const s = getState();
        if (s.selectedRow < 8) selectCell(s.selectedRow + 1, s.selectedCol);
        break;
      }
      case 'ArrowLeft': {
        const s = getState();
        if (s.selectedCol > 0) selectCell(s.selectedRow, s.selectedCol - 1);
        break;
      }
      case 'ArrowRight': {
        const s = getState();
        if (s.selectedCol < 8) selectCell(s.selectedRow, s.selectedCol + 1);
        break;
      }
    }
  });
```

**Tests:**
- No automated test framework. Manual verification:
  1. `npm run build` succeeds
  2. `npm run dev` — game loads normally
  3. Double-tap spacebar — snake game appears over the grid
  4. Arrow keys control the snake
  5. Eating food increases score and speed
  6. Wall/self collision shows game over with score
  7. After game over delay, returns to Sudoku automatically
  8. Double-spacebar during snake exits back to Sudoku
  9. Escape during snake exits back to Sudoku
  10. Sudoku timer pauses during snake and resumes on exit
  11. High score persists across sessions (check localStorage)

**Acceptance Criteria:**
- [ ] `npm run build` succeeds with no errors
- [ ] Double-spacebar (within 500ms) activates Snake overlay on the grid
- [ ] Snake renders with sakura theme (pink gradient body, blossom food)
- [ ] Arrow keys control snake direction
- [ ] Score displays and increments on eating food
- [ ] Speed increases as score grows
- [ ] Game over on wall or self collision, auto-returns after 1.5s
- [ ] Double-spacebar and Escape both exit Snake mode
- [ ] Sudoku timer pauses during Snake and resumes on exit
- [ ] High score saved to localStorage key `sakura-snake-highscore`
- [ ] Sudoku game state fully preserved after returning from Snake
