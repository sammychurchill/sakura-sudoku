// Game state management

import { generatePuzzle, getConflicts, isBoardComplete, type Board, type Difficulty } from './sudoku';

export interface CellState {
  value: number;
  pencilMarks: Set<number>;
  isClue: boolean;
}

interface Move {
  row: number;
  col: number;
  prevValue: number;
  prevPencilMarks: Set<number>;
  newValue: number;
  newPencilMarks: Set<number>;
}

export type MascotMood = 'idle' | 'happy' | 'surprised' | 'celebrating';

export interface GameState {
  cells: CellState[][];
  solution: Board;
  selectedRow: number;
  selectedCol: number;
  pencilMode: boolean;
  errorHighlighting: boolean;
  hintsRemaining: number;
  difficulty: Difficulty;
  undoStack: Move[];
  timerSeconds: number;
  isRunning: boolean;
  isComplete: boolean;
  mascotMood: MascotMood;
  mascotMoodTimeout: ReturnType<typeof setTimeout> | null;
}

export type GameEventCallback = (state: GameState) => void;

let state: GameState;
let listeners: GameEventCallback[] = [];
let timerInterval: ReturnType<typeof setInterval> | null = null;

function notify() {
  for (const cb of listeners) cb(state);
}

export function subscribe(cb: GameEventCallback) {
  listeners.push(cb);
}

export function getState(): GameState {
  return state;
}

function getCurrentBoard(): Board {
  return state.cells.map(row => row.map(cell => cell.value));
}

function setMascotMood(mood: MascotMood, duration?: number) {
  if (state.mascotMoodTimeout) clearTimeout(state.mascotMoodTimeout);
  state.mascotMood = mood;
  if (duration) {
    state.mascotMoodTimeout = setTimeout(() => {
      state.mascotMood = 'idle';
      state.mascotMoodTimeout = null;
      notify();
    }, duration);
  }
}

function checkRowColBoxComplete(row: number, col: number): boolean {
  const board = getCurrentBoard();
  // Check row
  const rowSet = new Set(board[row]);
  if (rowSet.size === 9 && !rowSet.has(0)) return true;
  // Check col
  const colSet = new Set<number>();
  for (let r = 0; r < 9; r++) colSet.add(board[r][col]);
  if (colSet.size === 9 && !colSet.has(0)) return true;
  // Check box
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  const boxSet = new Set<number>();
  for (let r = br; r < br + 3; r++) {
    for (let c = bc; c < bc + 3; c++) {
      boxSet.add(board[r][c]);
    }
  }
  if (boxSet.size === 9 && !boxSet.has(0)) return true;
  return false;
}

export function startGame(difficulty: Difficulty) {
  if (timerInterval) clearInterval(timerInterval);

  const { puzzle, solution } = generatePuzzle(difficulty);
  const cells: CellState[][] = [];
  for (let r = 0; r < 9; r++) {
    cells[r] = [];
    for (let c = 0; c < 9; c++) {
      cells[r][c] = {
        value: puzzle[r][c],
        pencilMarks: new Set(),
        isClue: puzzle[r][c] !== 0,
      };
    }
  }

  state = {
    cells,
    solution,
    selectedRow: -1,
    selectedCol: -1,
    pencilMode: false,
    errorHighlighting: true,
    hintsRemaining: 3,
    difficulty,
    undoStack: [],
    timerSeconds: 0,
    isRunning: true,
    isComplete: false,
    mascotMood: 'idle',
    mascotMoodTimeout: null,
  };

  timerInterval = setInterval(() => {
    if (state.isRunning && !state.isComplete) {
      state.timerSeconds++;
      notify();
    }
  }, 1000);

  notify();
}

export function selectCell(row: number, col: number) {
  state.selectedRow = row;
  state.selectedCol = col;
  notify();
}

export function placeNumber(num: number) {
  const { selectedRow: r, selectedCol: c } = state;
  if (r < 0 || c < 0 || state.isComplete) return;
  const cell = state.cells[r][c];
  if (cell.isClue) return;

  const prevValue = cell.value;
  const prevMarks = new Set(cell.pencilMarks);

  if (state.pencilMode) {
    // Toggle pencil mark
    if (cell.value !== 0) return; // Can't pencil mark a filled cell
    if (cell.pencilMarks.has(num)) {
      cell.pencilMarks.delete(num);
    } else {
      cell.pencilMarks.add(num);
    }
    state.undoStack.push({
      row: r, col: c,
      prevValue, prevPencilMarks: prevMarks,
      newValue: cell.value, newPencilMarks: new Set(cell.pencilMarks),
    });
  } else {
    // Place number
    cell.value = num;
    cell.pencilMarks.clear();
    state.undoStack.push({
      row: r, col: c,
      prevValue, prevPencilMarks: prevMarks,
      newValue: num, newPencilMarks: new Set(),
    });

    // Trim undo stack
    if (state.undoStack.length > 100) {
      state.undoStack = state.undoStack.slice(-100);
    }

    // Check for conflicts
    const board = getCurrentBoard();
    const conflicts = getConflicts(board, r, c, num);
    if (conflicts.length > 0) {
      setMascotMood('surprised', 1500);
    } else if (checkRowColBoxComplete(r, c)) {
      setMascotMood('happy', 2000);
    }

    // Check completion
    if (isBoardComplete(board)) {
      state.isComplete = true;
      state.isRunning = false;
      setMascotMood('celebrating');
      if (timerInterval) clearInterval(timerInterval);
    }
  }

  notify();
}

export function eraseCell() {
  const { selectedRow: r, selectedCol: c } = state;
  if (r < 0 || c < 0 || state.isComplete) return;
  const cell = state.cells[r][c];
  if (cell.isClue) return;

  const prevValue = cell.value;
  const prevMarks = new Set(cell.pencilMarks);

  cell.value = 0;
  cell.pencilMarks.clear();

  state.undoStack.push({
    row: r, col: c,
    prevValue, prevPencilMarks: prevMarks,
    newValue: 0, newPencilMarks: new Set(),
  });

  notify();
}

export function undo() {
  if (state.undoStack.length === 0 || state.isComplete) return;
  const move = state.undoStack.pop()!;
  const cell = state.cells[move.row][move.col];
  cell.value = move.prevValue;
  cell.pencilMarks = new Set(move.prevPencilMarks);
  notify();
}

export function togglePencilMode() {
  state.pencilMode = !state.pencilMode;
  notify();
}

export function toggleErrorHighlighting() {
  state.errorHighlighting = !state.errorHighlighting;
  notify();
}

export function useHint() {
  const { selectedRow: r, selectedCol: c } = state;
  if (r < 0 || c < 0 || state.isComplete) return;
  if (state.hintsRemaining <= 0) return;
  const cell = state.cells[r][c];
  if (cell.isClue) return;
  if (cell.value === state.solution[r][c]) return; // Already correct

  const prevValue = cell.value;
  const prevMarks = new Set(cell.pencilMarks);

  cell.value = state.solution[r][c];
  cell.pencilMarks.clear();
  state.hintsRemaining--;

  state.undoStack.push({
    row: r, col: c,
    prevValue, prevPencilMarks: prevMarks,
    newValue: cell.value, newPencilMarks: new Set(),
  });

  setMascotMood('happy', 1500);

  // Check completion
  const board = getCurrentBoard();
  if (isBoardComplete(board)) {
    state.isComplete = true;
    state.isRunning = false;
    setMascotMood('celebrating');
    if (timerInterval) clearInterval(timerInterval);
  }

  notify();
}

export function pauseTimer() {
  state.isRunning = false;
}

export function resumeTimer() {
  if (!state.isComplete) state.isRunning = true;
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
