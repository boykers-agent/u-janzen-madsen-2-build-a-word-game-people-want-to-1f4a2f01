// The game state: one 90-second round, a board, a chain, and the echo rule.
// The echo rule: after the first word, each word must start with the last letter of the
// word before it. Keeping the echo grows the chain multiplier; breaking it resets the chain.
import { ECHO_BONUS, FILLER_BAG, GOAL_SCORE, LETTER_POINTS, MAX_WORD, MIN_WORD, ROUND_SECONDS, WILD_LETTER } from './config.js';
import { buildBoard } from './grid.js';
import { WORD_SET } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Letter points for a traced word, the wild star counting as the letter it stands for. */
export function wordPoints(word) {
  let points = 0;
  for (const letter of word) points += LETTER_POINTS[letter] ?? 1;
  return points;
}

export function createGame(random) {
  const board = buildBoard(random);
  const state = {
    screen: SCREEN_TITLE,
    letters: board.letters,
    planted: board.planted,
    random,
    selected: [],
    usedWords: [],
    found: [],
    score: 0,
    chain: 0,
    bestChain: 0,
    echoLetter: null,
    secondsLeft: ROUND_SECONDS,
    message: '',
    messageKind: '',
    bestWord: null,
    startedAt: 0,
    elapsedMs: 0,
  };

  function wordOf(selected) {
    return selected.map((cell) => state.letters[cell]).join('');
  }

  /** The letter the next word must start with, or null before the first word. */
  function requiredStart() {
    return state.echoLetter;
  }

  function refill(selected) {
    for (const cell of selected) {
      state.letters[cell] = state.random.pick(FILLER_BAG.split(''));
    }
  }

  /**
   * Resolve a traced word that runs through wild stars: a star stands for any letter, so try
   * every substitution until one makes a dictionary word (one star at most is traced in
   * practice — the board holds a single star — so this stays cheap).
   */
  function resolveWord(raw, preferStart) {
    if (!raw.includes(WILD_LETTER)) return WORD_SET.has(raw) ? raw : null;
    const at = raw.indexOf(WILD_LETTER);
    // A wild star in first place tries the echo letter first, so it still honours the echo.
    const order = [];
    if (at === 0 && preferStart) order.push(preferStart);
    for (let code = 65; code <= 90; code += 1) {
      const letter = String.fromCharCode(code);
      if (!order.includes(letter)) order.push(letter);
    }
    for (const letter of order) {
      const tried = raw.slice(0, at) + letter + raw.slice(at + 1);
      const resolved = resolveWord(tried, preferStart);
      if (resolved !== null) return resolved;
    }
    return null;
  }

  /**
   * Submit the traced word. Returns true when it scores. Every outcome writes a message the
   * player can read: what happened and why, never a silent reject.
   */
  function submitWord() {
    const selected = state.selected;
    const raw = wordOf(selected);
    state.selected = [];
    if (selected.length < MIN_WORD) {
      state.message = `Too short — words need ${MIN_WORD} letters or more.`;
      state.messageKind = 'bad';
      return false;
    }
    if (selected.length > MAX_WORD) {
      state.message = `Too long — words cap at ${MAX_WORD} letters.`;
      state.messageKind = 'bad';
      return false;
    }
    if (state.echoLetter !== null && raw[0] !== state.echoLetter && raw[0] !== WILD_LETTER) {
      // A good word that breaks the echo still scores — at ×1, starting a fresh chain.
      state.chain = 0;
    }
    const word = resolveWord(raw, state.echoLetter);
    if (word === null) {
      state.message = `${raw} is not in the word list.`;
      state.messageKind = 'bad';
      return false;
    }
    if (state.usedWords.includes(word)) {
      state.message = `${word} was already played — find a new word.`;
      state.messageKind = 'bad';
      return false;
    }
    const base = wordPoints(word);
    const echo = state.echoLetter !== null && word[0] === state.echoLetter;
    state.chain += 1;
    state.bestChain = Math.max(state.bestChain, state.chain);
    const multiplier = state.chain;
    const gained = base * multiplier + (echo ? ECHO_BONUS : 0);
    state.score += gained;
    state.usedWords.push(word);
    state.found.unshift({ word, points: gained, chain: state.chain });
    if (state.bestWord === null || gained > state.bestWord.points) {
      state.bestWord = { word, points: gained };
    }
    state.echoLetter = raw[raw.length - 1] === WILD_LETTER ? word[word.length - 1] : raw[raw.length - 1];
    state.message = echo
      ? `+${gained} — ${word} echoes ×${multiplier}! Next word starts with ${state.echoLetter}.`
      : state.chain === 1 && state.usedWords.length > 1
        ? `+${gained} — ${word}, but the echo broke: fresh chain ×1. Next word starts with ${state.echoLetter}.`
        : `+${gained} — ${word}! Now echo it: next word starts with ${state.echoLetter}.`;
    state.messageKind = 'good';
    refill(selected);
    return true;
  }

  function startRound() {
    state.screen = SCREEN_PLAY;
    state.secondsLeft = ROUND_SECONDS;
    state.startedAt = Date.now();
    state.elapsedMs = 0;
    state.message = 'Trace a word of 3+ letters — click letters, or type them.';
    state.messageKind = '';
  }

  /** A fresh board and a clean slate, in place, so input keeps working after a restart. */
  function resetRound() {
    const fresh = buildBoard(state.random);
    state.letters = fresh.letters;
    state.planted = fresh.planted;
    state.selected = [];
    state.usedWords = [];
    state.found = [];
    state.score = 0;
    state.chain = 0;
    state.bestChain = 0;
    state.echoLetter = null;
    state.bestWord = null;
    state.screen = SCREEN_TITLE;
    state.secondsLeft = ROUND_SECONDS;
    state.message = '';
    state.messageKind = '';
  }

  function endRound() {
    state.screen = SCREEN_OVER;
    state.selected = [];
    state.elapsedMs = Date.now() - state.startedAt;
    state.message = state.score >= GOAL_SCORE
      ? `Goal beaten — ${state.score} points!`
      : `${state.score} points — the goal was ${GOAL_SCORE}.`;
    state.messageKind = state.score >= GOAL_SCORE ? 'good' : '';
  }

  function tick() {
    if (state.screen !== SCREEN_PLAY) return;
    const left = ROUND_SECONDS - Math.floor((Date.now() - state.startedAt) / 1000);
    state.secondsLeft = Math.max(0, left);
    if (state.secondsLeft === 0) endRound();
  }

  return { state, submitWord, startRound, endRound, tick, wordOf, requiredStart, resetRound };
}
