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
  food: Point | null;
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
let gameOverTimeout: ReturnType<typeof setTimeout> | null = null;
let onExitCallback: (() => void) | null = null;
let cellSize = 0;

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
function spawnFood(): Point | null {
  if (state!.snake.length >= GRID_SIZE * GRID_SIZE) return null;
  while (true) {
    const p = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    if (!state!.snake.some(s => s.x === p.x && s.y === p.y)) return p;
  }
}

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
    const t = snake.length > 1 ? (snake.length - 1 - i) / (snake.length - 1) : 1;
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
  if (!food) return;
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

// ========== Game Logic ==========
function tick() {
  if (!state || !ctx || !canvas || state.gameOver) return;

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

  if (state.food && newHead.x === state.food.x && newHead.y === state.food.y) {
    state.score++;
    if (state.score > state.highScore) {
      state.highScore = state.score;
      saveHighScore(state.highScore);
    }
    const newFood = spawnFood();
    if (!newFood) {
      endGame();
      return;
    }
    state.food = newFood;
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
  gameOverTimeout = setTimeout(() => {
    const cb = onExitCallback;
    cleanup();
    cb?.();
  }, GAME_OVER_DELAY);
}

function cleanup() {
  onExitCallback = null;
  if (tickTimeout) {
    clearTimeout(tickTimeout);
    tickTimeout = null;
  }
  if (gameOverTimeout) {
    clearTimeout(gameOverTimeout);
    gameOverTimeout = null;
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
    food: null,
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
