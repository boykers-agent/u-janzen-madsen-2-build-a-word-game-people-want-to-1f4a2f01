// The letter board: a 5x5 grid built by planting real words on it, then filling the rest.
// Planting words guarantees a fresh board always has words to find.
import { FILLER_BAG, GRID_SIZE, WILD_COUNT, WILD_LETTER } from './config.js';
import { PLANTABLE } from './words.js';

export const CELL_COUNT = GRID_SIZE * GRID_SIZE;

export function rowOf(index) {
  return Math.floor(index / GRID_SIZE);
}
export function colOf(index) {
  return index % GRID_SIZE;
}
export function indexOf(row, col) {
  return row * GRID_SIZE + col;
}
export function inGrid(row, col) {
  return row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE;
}
/** The 8 neighbours of a cell (up, down, left, right and diagonals). */
export function neighbours(index) {
  const row = rowOf(index);
  const col = colOf(index);
  const found = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      if (inGrid(row + dr, col + dc)) found.push(indexOf(row + dr, col + dc));
    }
  }
  return found;
}

/** A random walk of `length` distinct cells, each step to a neighbour. */
function randomPath(random, length) {
  const start = random.int(CELL_COUNT);
  const path = [start];
  const used = new Set([start]);
  while (path.length < length) {
    const options = neighbours(path[path.length - 1]).filter((cell) => !used.has(cell));
    if (options.length === 0) return null;
    const next = random.pick(options);
    path.push(next);
    used.add(next);
  }
  return path;
}

/**
 * Build a board: plant several dictionary words on empty cells (a word is planted only where
 * every cell is still empty, so planted words never overwrite each other), drop one wild star,
 * then fill the rest with weighted random letters.
 */
export function buildBoard(random) {
  const letters = new Array(CELL_COUNT).fill('');
  const planted = [];
  const candidates = random.shuffle(PLANTABLE);
  for (const word of candidates) {
    if (planted.length >= 7) break;
    const path = randomPath(random, word.length);
    if (path === null) continue;
    if (path.some((cell) => letters[cell] !== '')) continue;
    path.forEach((cell, i) => {
      letters[cell] = word[i];
    });
    planted.push({ word, path });
  }
  const empty = letters.map((letter, i) => (letter === '' ? i : -1)).filter((i) => i >= 0);
  const wildCells = random.shuffle(empty).slice(0, WILD_COUNT);
  for (const cell of wildCells) letters[cell] = WILD_LETTER;
  for (let i = 0; i < CELL_COUNT; i += 1) {
    if (letters[i] === '') letters[i] = random.pick(FILLER_BAG.split(''));
  }
  return { letters, planted };
}

/** Find a trace for `word` on the current board (used by the screenshot autopilot). */
export function findTrace(letters, word, startLetter) {
  const target = word.toUpperCase();
  function search(cell, at, used) {
    const shown = letters[cell];
    const matches = shown === WILD_LETTER || shown === target[at];
    if (!matches) return null;
    const next = [...used, cell];
    if (at === target.length - 1) return next;
    for (const near of neighbours(cell)) {
      if (used.includes(near)) continue;
      const found = search(near, at + 1, next);
      if (found) return found;
    }
    return null;
  }
  for (let cell = 0; cell < CELL_COUNT; cell += 1) {
    if (startLetter && letters[cell] !== startLetter && letters[cell] !== WILD_LETTER) continue;
    const found = search(cell, 0, []);
    if (found) return found;
  }
  return null;
}
