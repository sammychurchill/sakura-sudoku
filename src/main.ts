// Main entry point — wires up UI to game state

import {
  startGame, selectCell, placeNumber, eraseCell, undo,
  togglePencilMode, toggleErrorHighlighting, useHint,
  subscribe, getState, pauseTimer, resumeTimer, formatTime,
  type GameState,
} from './game';
import { getConflicts, type Difficulty } from './sudoku';
import { initMascot, setMascotMood } from './mascot';
import { initPetals, burstPetals, pausePetals, resumePetals } from './petals';
import { initSnake, stopSnake, handleSnakeKey, isSnakeActive } from './snake';

// DOM references
const gridEl = document.getElementById('grid')!;
const timerEl = document.getElementById('timer')!;
const hintCountEl = document.getElementById('hint-count')!;
const pencilBtn = document.getElementById('pencil-btn')!;
const errorToggleBtn = document.getElementById('error-toggle-btn')!;
const undoBtn = document.getElementById('undo-btn')!;
const eraseBtn = document.getElementById('erase-btn')!;
const hintBtn = document.getElementById('hint-btn')!;
const newGameBtn = document.getElementById('new-game-btn')!;
const mascotContainer = document.getElementById('mascot')!;
const petalsCanvas = document.getElementById('petals-canvas') as HTMLCanvasElement;
const completionOverlay = document.getElementById('completion-overlay')!;
const completionTime = document.getElementById('completion-time')!;
const completionNewGame = document.getElementById('completion-new-game')!;
const confirmOverlay = document.getElementById('confirm-overlay')!;
const confirmYes = document.getElementById('confirm-yes')!;
const confirmNo = document.getElementById('confirm-no')!;
const diffButtons = document.querySelectorAll('.diff-btn');
const numButtons = document.querySelectorAll('.num-btn');

let currentDifficulty: Difficulty = 'gentle';
let cells: HTMLElement[][] = [];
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

// Build the 9x9 grid
function buildGrid() {
  gridEl.innerHTML = '';
  cells = [];
  for (let r = 0; r < 9; r++) {
    cells[r] = [];
    for (let c = 0; c < 9; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.row = r.toString();
      cell.dataset.col = c.toString();

      // Add border classes for 3x3 boxes
      if (r % 3 === 0 && r !== 0) cell.classList.add('border-top');
      if (c % 3 === 0 && c !== 0) cell.classList.add('border-left');

      cell.addEventListener('click', () => selectCell(r, c));
      gridEl.appendChild(cell);
      cells[r][c] = cell;
    }
  }
}

// Render the grid from game state
function render(state: GameState) {
  const board = state.cells.map(row => row.map(c => c.value));
  const sel = { r: state.selectedRow, c: state.selectedCol };
  const selectedValue = sel.r >= 0 && sel.c >= 0 ? state.cells[sel.r][sel.c].value : 0;

  // Find all conflicts for error highlighting
  const conflictSet = new Set<string>();
  if (state.errorHighlighting) {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] !== 0 && !state.cells[r][c].isClue) {
          const conflicts = getConflicts(board, r, c, board[r][c]);
          if (conflicts.length > 0) {
            conflictSet.add(`${r},${c}`);
            for (const [cr, cc] of conflicts) {
              conflictSet.add(`${cr},${cc}`);
            }
          }
        }
      }
    }
  }

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const el = cells[r][c];
      const cellState = state.cells[r][c];

      // Reset classes
      el.className = 'cell';
      if (r % 3 === 0 && r !== 0) el.classList.add('border-top');
      if (c % 3 === 0 && c !== 0) el.classList.add('border-left');

      // Selected cell highlighting
      if (sel.r >= 0 && sel.c >= 0) {
        if (r === sel.r && c === sel.c) {
          el.classList.add('selected');
        } else if (r === sel.r || c === sel.c) {
          el.classList.add('highlighted');
        } else {
          // Same 3x3 box
          const selBoxR = Math.floor(sel.r / 3);
          const selBoxC = Math.floor(sel.c / 3);
          if (Math.floor(r / 3) === selBoxR && Math.floor(c / 3) === selBoxC) {
            el.classList.add('highlighted');
          }
        }

        // Same number highlighting
        if (selectedValue !== 0 && cellState.value === selectedValue && !(r === sel.r && c === sel.c)) {
          el.classList.add('same-number');
        }
      }

      // Clue vs user-entered
      if (cellState.isClue) {
        el.classList.add('clue');
      }

      // Error highlighting
      if (conflictSet.has(`${r},${c}`) && !cellState.isClue) {
        el.classList.add('error');
      }

      // Cell content
      if (cellState.value !== 0) {
        el.textContent = cellState.value.toString();
        el.classList.remove('pencil-cell');
      } else if (cellState.pencilMarks.size > 0) {
        el.textContent = '';
        el.classList.add('pencil-cell');
        // Create pencil marks grid
        let markHTML = '';
        for (let n = 1; n <= 9; n++) {
          markHTML += `<span class="pencil-mark">${cellState.pencilMarks.has(n) ? n : ''}</span>`;
        }
        el.innerHTML = markHTML;
      } else {
        el.textContent = '';
      }
    }
  }

  // Timer
  timerEl.textContent = formatTime(state.timerSeconds);

  // Hints
  hintCountEl.textContent = `(${state.hintsRemaining})`;

  // Pencil mode
  pencilBtn.classList.toggle('active', state.pencilMode);

  // Error highlighting toggle
  errorToggleBtn.classList.toggle('active', state.errorHighlighting);

  // Mascot mood
  setMascotMood(mascotContainer, state.mascotMood);

  // Number button highlighting - highlight the number matching selected cell
  numButtons.forEach(btn => {
    const num = parseInt((btn as HTMLElement).dataset.num!);
    (btn as HTMLElement).classList.toggle('active-num', selectedValue === num && selectedValue !== 0);
  });

  // Completion
  if (state.isComplete) {
    completionOverlay.classList.remove('hidden');
    completionTime.textContent = `Time: ${formatTime(state.timerSeconds)}`;
    burstPetals(40);
  } else {
    completionOverlay.classList.add('hidden');
  }
}

// Event listeners
function setupEvents() {
  // Difficulty buttons
  diffButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      diffButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentDifficulty = (btn as HTMLElement).dataset.difficulty as Difficulty;
    });
  });

  // New game
  newGameBtn.addEventListener('click', () => {
    const state = getState();
    if (state && !state.isComplete && state.timerSeconds > 0) {
      confirmOverlay.classList.remove('hidden');
    } else {
      startGame(currentDifficulty);
    }
  });

  confirmYes.addEventListener('click', () => {
    confirmOverlay.classList.add('hidden');
    startGame(currentDifficulty);
  });

  confirmNo.addEventListener('click', () => {
    confirmOverlay.classList.add('hidden');
  });

  completionNewGame.addEventListener('click', () => {
    startGame(currentDifficulty);
  });

  // Tools
  undoBtn.addEventListener('click', undo);
  eraseBtn.addEventListener('click', eraseCell);
  pencilBtn.addEventListener('click', togglePencilMode);
  hintBtn.addEventListener('click', useHint);
  errorToggleBtn.addEventListener('click', toggleErrorHighlighting);

  // Number pad
  numButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const num = parseInt((btn as HTMLElement).dataset.num!);
      placeNumber(num);
    });
  });

  // Keyboard input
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
      if (handleSnakeKey(e.key)) {
        e.preventDefault();
      }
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

  // Pause/resume on visibility change
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseTimer();
      pausePetals();
    } else {
      if (!isSnakeActive()) resumeTimer();
      resumePetals();
    }
  });
}

// Initialize
buildGrid();
initMascot(mascotContainer);
initPetals(petalsCanvas);
subscribe(render);
setupEvents();
startGame(currentDifficulty);
