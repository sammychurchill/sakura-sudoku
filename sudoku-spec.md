# Sakura Sudoku — App Spec

A cozy, sakura-themed web-based Sudoku game. Clean, calming, and pleasant to use.

## Visual Theme
- Soft pastel sakura/cherry blossom colour palette:
  - Background: warm off-white or very pale pink
  - Grid lines: soft charcoal or muted rose
  - Accent colours: sakura pink, soft green for leaves, warm cream
- Subtle sakura petal particles drifting slowly across the background (CSS or canvas animation, gentle and non-distracting)
- Rounded corners on UI elements, soft drop shadows
- Clean sans-serif font for numbers (e.g. system font stack), with a slightly decorative font for headings/titles
- The overall feel should be: cozy, calm, like a nice stationery app

## Mascot
- A small illustrated character — something like a tiny round bird (java sparrow or similar) or a small cat sitting among cherry blossoms
- Rendered as an SVG or simple CSS illustration
- Positioned in a corner of the page, not on the grid
- Subtle idle animation (gentle bobbing, blinking, or a small petal landing on it)
- Should feel like a companion, not a distraction — no speech bubbles, no interaction needed
- Reacts gently to events:
  - Looks happy when you complete a row/column/box
  - Looks surprised when you make an error
  - Celebrates (small animation) when you complete the puzzle

## Game Features

### Difficulty Levels
- Three levels: Gentle, Tricky, Challenging
- Selectable before starting a new game
- Gentle: ~35 clues, Tricky: ~28 clues, Challenging: ~22 clues

### Puzzle Generation
- Generate valid Sudoku puzzles with unique solutions
- Ensure the selected difficulty is appropriate (not just random cell removal)

### Core Gameplay
- 9x9 grid, standard Sudoku rules
- Click a cell to select it, then press a number key (1-9) to place a digit
- Highlight the selected cell, its row, column, and 3x3 box
- Highlight all cells with the same number as the selected cell
- Pre-filled clue cells are visually distinct (bolder, slightly different colour) and cannot be edited

### Pencil Mode
- Toggle button to switch between pen and pencil mode
- Pencil mode enters small candidate numbers in a cell (corner marks)
- Multiple pencil marks per cell, toggle individual numbers on/off
- Pencil marks are visually smaller and lighter than placed digits
- Pencil marks auto-clear when a firm number is placed in that cell

### Tools
- **Undo** — step back through moves (at least 20 levels of undo)
- **Erase** — clear the selected cell (placed number or all pencil marks)
- **Hint** — reveal the correct number for the selected cell (limited to 3 per game, show remaining count)
- **New Game** — start a new puzzle (confirm if current game is in progress)
- **Timer** — elapsed time display, starts when puzzle begins, pauses if you navigate away

### Error Handling
- Option to enable/disable error highlighting (toggle in settings)
- When enabled: if a placed number conflicts with the same row/column/box, highlight it in soft red
- Do not immediately reveal whether the number is correct — only show conflicts

### Completion
- Detect when the puzzle is complete and valid
- Show a gentle celebration: mascot animation, maybe a brief shower of sakura petals
- Display completion time

## Layout
- Centred on the page
- Grid is the main focus, tools arranged neatly below or beside it
- Difficulty selector and new game button above the grid
- Timer in a subtle position (top corner or near the grid header)
- Mascot in the bottom-right area, outside the grid
- Responsive enough to work on a laptop screen but does not need to be mobile-optimised
