// Sudoku puzzle generation and solving

export type Board = number[][];
export type Difficulty = 'gentle' | 'tricky' | 'challenging';

const CLUE_COUNTS: Record<Difficulty, number> = {
  gentle: 35,
  tricky: 28,
  challenging: 22,
};

function createEmptyBoard(): Board {
  return Array.from({ length: 9 }, () => Array(9).fill(0));
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function isValid(board: Board, row: number, col: number, num: number): boolean {
  for (let i = 0; i < 9; i++) {
    if (board[row][i] === num) return false;
    if (board[i][col] === num) return false;
  }
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (board[r][c] === num) return false;
    }
  }
  return true;
}

function solve(board: Board): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0) {
        const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
        for (const n of nums) {
          if (isValid(board, r, c, n)) {
            board[r][c] = n;
            if (solve(board)) return true;
            board[r][c] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

function countSolutions(board: Board, limit: number): number {
  let count = 0;
  function search(): boolean {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] === 0) {
          for (let n = 1; n <= 9; n++) {
            if (isValid(board, r, c, n)) {
              board[r][c] = n;
              if (search()) return true;
              board[r][c] = 0;
            }
          }
          return false;
        }
      }
    }
    count++;
    return count >= limit;
  }
  search();
  return count;
}

export function generatePuzzle(difficulty: Difficulty): { puzzle: Board; solution: Board } {
  // Generate a complete valid board
  const solution = createEmptyBoard();
  solve(solution);

  // Copy to puzzle and remove cells
  const puzzle: Board = solution.map(row => [...row]);
  const targetClues = CLUE_COUNTS[difficulty];
  const totalCells = 81;
  const toRemove = totalCells - targetClues;

  // Generate list of all positions, shuffled
  const positions: [number, number][] = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      positions.push([r, c]);
    }
  }
  const shuffledPositions = shuffle(positions);

  let removed = 0;
  for (const [r, c] of shuffledPositions) {
    if (removed >= toRemove) break;
    const backup = puzzle[r][c];
    puzzle[r][c] = 0;

    // Check unique solution
    const testBoard = puzzle.map(row => [...row]);
    if (countSolutions(testBoard, 2) === 1) {
      removed++;
    } else {
      puzzle[r][c] = backup;
    }
  }

  return { puzzle, solution };
}

export function getConflicts(board: Board, row: number, col: number, num: number): [number, number][] {
  if (num === 0) return [];
  const conflicts: [number, number][] = [];
  for (let i = 0; i < 9; i++) {
    if (i !== col && board[row][i] === num) conflicts.push([row, i]);
    if (i !== row && board[i][col] === num) conflicts.push([i, col]);
  }
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (r !== row && c !== col && board[r][c] === num) {
        // Avoid duplicates from row/col check
        if (!conflicts.some(([cr, cc]) => cr === r && cc === c)) {
          conflicts.push([r, c]);
        }
      }
    }
  }
  return conflicts;
}

export function isBoardComplete(board: Board): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0) return false;
    }
  }
  // Check all rows, cols, boxes
  for (let i = 0; i < 9; i++) {
    const rowSet = new Set(board[i]);
    if (rowSet.size !== 9) return false;
    const colSet = new Set<number>();
    for (let r = 0; r < 9; r++) colSet.add(board[r][i]);
    if (colSet.size !== 9) return false;
  }
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      const boxSet = new Set<number>();
      for (let r = br * 3; r < br * 3 + 3; r++) {
        for (let c = bc * 3; c < bc * 3 + 3; c++) {
          boxSet.add(board[r][c]);
        }
      }
      if (boxSet.size !== 9) return false;
    }
  }
  return true;
}
