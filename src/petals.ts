// Sakura petal particle animation on canvas

interface Petal {
  x: number;
  y: number;
  size: number;
  rotation: number;
  rotationSpeed: number;
  speedX: number;
  speedY: number;
  opacity: number;
  color: string;
}

const PETAL_COLORS = [
  'rgba(248, 200, 212, ALPHA)',
  'rgba(252, 224, 232, ALPHA)',
  'rgba(244, 180, 196, ALPHA)',
  'rgba(255, 210, 220, ALPHA)',
];

const MAX_PETALS = 15;

let canvas: HTMLCanvasElement;
let ctx: CanvasRenderingContext2D;
let petals: Petal[] = [];
let animId: number;
let isActive = true;

function createPetal(): Petal {
  const color = PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)];
  return {
    x: Math.random() * canvas.width,
    y: -20,
    size: 6 + Math.random() * 8,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 0.02,
    speedX: (Math.random() - 0.5) * 0.5,
    speedY: 0.3 + Math.random() * 0.5,
    opacity: 0.4 + Math.random() * 0.4,
    color,
  };
}

function drawPetal(p: Petal) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.globalAlpha = p.opacity;

  const col = p.color.replace('ALPHA', p.opacity.toString());
  ctx.fillStyle = col;
  ctx.beginPath();
  // Petal shape using bezier curves
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(
    p.size * 0.4, -p.size * 0.5,
    p.size, -p.size * 0.3,
    p.size, 0
  );
  ctx.bezierCurveTo(
    p.size, p.size * 0.3,
    p.size * 0.4, p.size * 0.5,
    0, 0
  );
  ctx.fill();
  ctx.restore();
}

function update() {
  if (!isActive) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Spawn new petals
  if (petals.length < MAX_PETALS && Math.random() < 0.03) {
    petals.push(createPetal());
  }

  // Update and draw
  for (let i = petals.length - 1; i >= 0; i--) {
    const p = petals[i];
    p.x += p.speedX + Math.sin(p.y * 0.01) * 0.3;
    p.y += p.speedY;
    p.rotation += p.rotationSpeed;

    if (p.y > canvas.height + 20) {
      petals.splice(i, 1);
      continue;
    }

    drawPetal(p);
  }

  animId = requestAnimationFrame(update);
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

export function initPetals(canvasEl: HTMLCanvasElement) {
  canvas = canvasEl;
  const c = canvas.getContext('2d');
  if (!c) return;
  ctx = c;
  resize();
  window.addEventListener('resize', resize);
  update();
}

export function burstPetals(count: number = 30) {
  for (let i = 0; i < count; i++) {
    const p = createPetal();
    p.x = canvas.width * 0.3 + Math.random() * canvas.width * 0.4;
    p.y = canvas.height * 0.2 + Math.random() * canvas.height * 0.3;
    p.speedX = (Math.random() - 0.5) * 3;
    p.speedY = Math.random() * 2 - 0.5;
    p.opacity = 0.6 + Math.random() * 0.4;
    petals.push(p);
  }
}

export function pausePetals() {
  isActive = false;
  cancelAnimationFrame(animId);
}

export function resumePetals() {
  if (!isActive) {
    isActive = true;
    update();
  }
}
