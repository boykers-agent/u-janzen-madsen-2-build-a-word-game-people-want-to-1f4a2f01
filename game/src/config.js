// ECHO WORDS — tuning constants. One small game, one round, one twist:
// every word after the first must start with the last letter of the word before it.
export const GRID_SIZE = 5;
export const ROUND_SECONDS = 90;
export const MIN_WORD = 3;
export const MAX_WORD = 9;
export const GOAL_SCORE = 150;
export const ECHO_BONUS = 5;
export const WILD_LETTER = '★';
export const WILD_COUNT = 1;
/** Letter point values: vowels cheap, rare letters dear. */
export const LETTER_POINTS = {
  A: 1, E: 1, I: 1, O: 1, U: 1,
  B: 2, C: 2, D: 2, F: 2, G: 2, H: 2, L: 2, M: 2, N: 2, P: 2, R: 2, S: 2, T: 2, W: 2, Y: 2,
  J: 3, K: 3, V: 3, X: 3, Z: 4, Q: 4,
};
/** Weighted bag for filler letters: common letters turn up more often. */
export const FILLER_BAG = 'AAAAAAAAABBCCDDDEEEEEEEEFFGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUVVWWXYYZ';
/** Titles the end screen awards by score. */
export function titleFor(score) {
  if (score >= 300) return 'Word Weaver';
  if (score >= 200) return 'Echo Master';
  if (score >= GOAL_SCORE) return 'Word Smith';
  if (score >= 80) return 'Apprentice Echo';
  return 'First Echo';
}
