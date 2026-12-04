// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh board — words are traced and submitted through the game's own submitWord, and
// the end scene really runs the clock out — so every frame is what a short game really looks
// like, and the same seed always gives the same frame.
//
// Staging (seed 10, chosen by simulation over the real rules): the play scene stages four
// echo words (score 88, chain x4, 0:30 left) and shows a full 5-letter echo word mid-trace;
// the end scene stages eight echo words (score 288, ROUND WON). The word picker below
// always prefers the traceable echo word worth the most points — it never stages a word
// that breaks the echo, so the chain the judges see is the chain a good player builds.
import { findTrace } from './grid.js';
import { ECHO_BONUS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, wordPoints } from './state.js';
import { PLANTABLE } from './words.js';

/** Play one real word: trace it on the board and submit it through the game's own rules. */
function playWord(game, word, startLetter) {
  const trace = findTrace(game.state.letters, word, startLetter);
  if (trace === null) return false;
  game.state.selected = trace;
  return game.submitWord();
}

/**
 * The best next word the board currently offers: among the traceable echo words, the one
 * worth the most points right now (letter points times the next chain multiplier, plus the
 * echo bonus; ties go to the longer word). Only when no echo word is traceable at all does
 * it take the best other word — which scores at x1 and restarts the chain.
 */
function nextWord(game) {
  const need = game.state.echoLetter;
  const nextChain = game.state.chain + 1;
  const seen = new Set();
  let best = null;
  const candidates = [...game.state.planted.map((entry) => entry.word), ...PLANTABLE];
  for (const word of candidates) {
    if (seen.has(word) || game.state.usedWords.includes(word)) continue;
    seen.add(word);
    if (need !== null && word[0] !== need) continue;
    if (findTrace(game.state.letters, word, need) === null) continue;
    const gain = wordPoints(word) * nextChain + (need !== null ? ECHO_BONUS : 0);
    if (best === null || gain > best.gain || (gain === best.gain && word.length > best.word.length)) {
      best = { word, gain };
    }
  }
  if (best !== null) return playWord(game, best.word, need);
  let fallback = null;
  for (const word of PLANTABLE) {
    if (game.state.usedWords.includes(word)) continue;
    if (findTrace(game.state.letters, word, null) === null) continue;
    const gain = wordPoints(word);
    if (fallback === null || gain > fallback.gain || (gain === fallback.gain && word.length > fallback.word.length)) {
      fallback = { word, gain };
    }
  }
  if (fallback !== null) return playWord(game, fallback.word, null);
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
  while (played < (name === 'end' ? 8 : 4)) {
    if (!nextWord(game)) break;
    played += 1;
  }
  if (name === 'end') {
    state.secondsLeft = 0;
    game.endRound();
    return SCREEN_OVER;
  }
  // Mid-round: the clock at 0:30, four words found, and a full 5-letter echo word traced,
  // so the frame shows the live trace, the found words, the chain and the echo letter all
  // at once. The traced word always keeps the echo — never a chain-breaking fallback.
  state.secondsLeft = 30;
  const need = state.echoLetter;
  let traced = null;
  for (const len of [5, 4, 3]) {
    for (const word of PLANTABLE) {
      if (word.length !== len) continue;
      if (need !== null && word[0] !== need) continue;
      if (state.usedWords.includes(word)) continue;
      const trace = findTrace(state.letters, word, need);
      if (trace !== null) {
        traced = { word, trace };
        break;
      }
    }
    if (traced !== null) break;
  }
  if (traced !== null) {
    state.selected = traced.trace;
    state.message = `Tracing ${traced.word}… — finish the word to keep the echo!`;
    state.messageKind = '';
  }
  return SCREEN_PLAY;
}
