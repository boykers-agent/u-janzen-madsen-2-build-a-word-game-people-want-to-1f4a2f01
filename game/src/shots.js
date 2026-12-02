// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh board — words are traced and submitted through the game's own submitWord, and
// the end scene really runs the clock out — so every frame is what a short game really looks
// like, and the same seed always gives the same frame.
import { findTrace } from './grid.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './state.js';
import { PLANTABLE } from './words.js';

/** Play one real word: trace it on the board and submit it through the game's own rules. */
function playWord(game, word, startLetter) {
  const trace = findTrace(game.state.letters, word, startLetter);
  if (trace === null) return false;
  game.state.selected = trace;
  return game.submitWord();
}

/** The best next word the board currently offers: an echo word first, else any word. */
function nextWord(game) {
  const need = game.state.echoLetter;
  const tries = [];
  for (const word of game.state.planted.map((entry) => entry.word)) {
    if (need === null || word[0] === need) tries.push(word);
  }
  for (const word of PLANTABLE) {
    if (need !== null && word[0] !== need) continue;
    tries.push(word);
  }
  for (const word of tries) {
    if (playWord(game, word, need)) return true;
  }
  // No echo word is traceable: take any word (it scores at ×1 and restarts the chain).
  for (const word of PLANTABLE) {
    if (playWord(game, word, null)) return true;
  }
  return false;
}

/**
 * Set the game to the named scene (start, play or end; any other name is start) and return
 * the screen to draw.
 */
export function stageShot(name, game) {
  const { state } = game;
  if (name !== 'play' && name !== 'end') {
    return SCREEN_TITLE;
  }
  game.startRound();
  let played = 0;
  while (played < (name === 'end' ? 8 : 2)) {
    if (!nextWord(game)) break;
    played += 1;
  }
  if (name === 'end') {
    state.secondsLeft = 0;
    game.endRound();
    return SCREEN_OVER;
  }
  // Mid-round: the clock half run, and a third word half traced, so the frame shows the
  // trace, the found words, the chain and the echo letter all at once. Prefer a word that
  // keeps the echo; fall back to any traceable word (it scores at ×1, a fresh chain).
  state.secondsLeft = 45;
  const need = state.echoLetter;
  let traced = null;
  for (const word of PLANTABLE) {
    if (need !== null && word[0] !== need) continue;
    const trace = findTrace(state.letters, word, need);
    if (trace !== null && trace.length >= 3) {
      traced = { word, trace, echo: true };
      break;
    }
  }
  if (traced === null) {
    for (const word of PLANTABLE) {
      const trace = findTrace(state.letters, word, null);
      if (trace !== null && trace.length >= 3) {
        traced = { word, trace, echo: false };
        break;
      }
    }
  }
  if (traced !== null) {
    state.selected = traced.trace.slice(0, 3);
    state.message = traced.echo
      ? `Tracing ${traced.word.slice(0, 3)}… — finish the word to keep the echo!`
      : `Tracing ${traced.word.slice(0, 3)}… — a fresh word, worth ×1.`;
    state.messageKind = '';
  }
  return SCREEN_PLAY;
}
