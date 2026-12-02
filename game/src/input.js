// Input: mouse clicks on tiles and keyboard typing. Clicking a picked tile undoes back to
// it; typing a letter picks the matching neighbour tile; Enter submits the traced word.
import { neighbours } from './grid.js';

export const ACTION_CONFIRM = 1;
export const ACTION_CLEAR = 2;

export function createInput(game, renderer, onAction) {
  const { state, submitWord } = game;
  let actions = 0;

  function canPick(cell) {
    if (state.screen !== 'play') return false;
    if (state.selected.length === 0) return true;
    const last = state.selected[state.selected.length - 1];
    return neighbours(last).includes(cell) && !state.selected.includes(cell);
  }

  function pick(cell) {
    if (!canPick(cell)) return;
    state.selected.push(cell);
    onAction('pick');
  }

  function undoTo(cell) {
    const at = state.selected.indexOf(cell);
    if (at < 0) return;
    state.selected.length = at;
    onAction('pick');
  }

  function typeLetter(letter) {
    if (state.screen !== 'play') return;
    const last = state.selected.length === 0 ? null : state.selected[state.selected.length - 1];
    const options = last === null
      ? state.letters.map((_, i) => i)
      : neighbours(last).filter((cell) => !state.selected.includes(cell));
    const cell = options.find((i) => state.letters[i] === letter || state.letters[i] === '★');
    if (cell !== undefined) pick(cell);
  }

  renderer.tiles.forEach((tile) => {
    tile.addEventListener('click', () => {
      const cell = Number(tile.dataset.cell);
      if (state.selected.includes(cell)) undoTo(cell);
      else pick(cell);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (state.screen === 'play' && event.key === 'Enter' && state.selected.length > 0) {
        submitWord();
        onAction('submit');
      } else {
        actions |= ACTION_CONFIRM;
      }
      return;
    }
    if (state.screen !== 'play') return;
    if (event.key === 'Backspace') {
      event.preventDefault();
      state.selected.pop();
      onAction('pick');
    } else if (event.key === 'Escape') {
      state.selected = [];
      onAction('pick');
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      typeLetter(event.key.toUpperCase());
    }
  });

  // A click anywhere on the title or end screen starts (or restarts) the round.
  document.getElementById('overlay').addEventListener('click', () => {
    actions |= ACTION_CONFIRM;
  });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
