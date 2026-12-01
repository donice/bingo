import { FREE_INDEX, type Question } from './supabase';

export const GRID_SIZE = 5;
export const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;

// Winning lines: rows, columns, two diagonals.
export const WINNING_LINES: number[][] = (() => {
  const lines: number[][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    lines.push(Array.from({ length: GRID_SIZE }, (_, c) => r * GRID_SIZE + c));
  }
  for (let c = 0; c < GRID_SIZE; c++) {
    lines.push(Array.from({ length: GRID_SIZE }, (_, r) => r * GRID_SIZE + c));
  }
  lines.push(Array.from({ length: GRID_SIZE }, (_, i) => i * GRID_SIZE + i));
  lines.push(Array.from({ length: GRID_SIZE }, (_, i) => i * GRID_SIZE + (GRID_SIZE - 1 - i)));
  return lines;
})();

export function isWinningLine(line: number[], marked: Set<number>): boolean {
  return line.every((idx) => marked.has(idx));
}

export function getCompletedLines(marked: Set<number>): number[][] {
  return WINNING_LINES.filter((line) => isWinningLine(line, marked));
}

export function hasBingo(marked: Set<number>): boolean {
  return WINNING_LINES.some((line) => isWinningLine(line, marked));
}

export function markedSet(marks: number[]): Set<number> {
  const set = new Set<number>(marks);
  set.add(FREE_INDEX); // free space is always marked
  return set;
}

export function progressPercent(markedCount: number): number {
  const total = TOTAL_CELLS;
  return Math.round((markedCount / total) * 100);
}

// Fisher-Yates shuffle.
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Pick 24 questions (one per non-free cell), shuffled. Returns null if not enough.
export function pickQuestions(questions: Question[]): Question[] | null {
  if (questions.length < TOTAL_CELLS - 1) return null;
  return shuffle(questions).slice(0, TOTAL_CELLS - 1);
}

// Build the 25-cell array: 24 questions + FREE space at index 12.
export function buildCellQuestionIds(picked: Question[]): (string | null)[] {
  const cells: (string | null)[] = [];
  let qi = 0;
  for (let i = 0; i < TOTAL_CELLS; i++) {
    if (i === FREE_INDEX) {
      cells.push(null);
    } else {
      cells.push(picked[qi].id);
      qi++;
    }
  }
  return cells;
}
